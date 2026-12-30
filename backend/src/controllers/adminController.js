const User = require('../models/User');
const Incident = require('../models/Incident');
const SOSAlert = require('../models/SOSAlert');
const CrowdDetectionLog = require('../models/CrowdDetectionLog');
const HttpError = require('../utils/HttpError');
const asyncHandler = require('../utils/asyncHandler');
const { escapeRegex, buildPagination } = require('../utils/helpers');
const { toCSV } = require('../utils/csv');
const { CATEGORY_LABELS } = require('../constants');

exports.stats = asyncHandler(async (req, res) => {
  const [tourists, incidents, pending, resolved, activeSOS, aiAlerts] = await Promise.all([
    User.countDocuments({ role: 'tourist' }),
    Incident.countDocuments(),
    Incident.countDocuments({ status: 'Pending' }),
    Incident.countDocuments({ status: 'Resolved' }),
    SOSAlert.countDocuments({ status: { $in: ['Active', 'Acknowledged'] } }),
    CrowdDetectionLog.countDocuments({ status: 'Overcrowded', reviewStatus: 'pending' }),
  ]);
  res.json({ tourists, incidents, pending, resolved, activeSOS, aiAlerts });
});

const shortDate = (d) => d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short' });

// Groups incidents into time buckets: { label, total, resolved, pending }
function bucketise(incidents, buckets) {
  return buckets.map(({ label, start, end }) => {
    const inside = incidents.filter((i) => i.createdAt >= start && i.createdAt < end);
    const resolved = inside.filter((i) => i.status === 'Resolved').length;
    return { label, total: inside.length, resolved, pending: inside.length - resolved };
  });
}

exports.analytics = asyncHandler(async (req, res) => {
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const addDays = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);

  const daily = Array.from({ length: 14 }, (_, i) => {
    const start = addDays(today, i - 13);
    return { label: shortDate(start), start, end: addDays(start, 1) };
  });
  const mondayThisWeek = addDays(today, -((today.getDay() + 6) % 7));
  const weekly = Array.from({ length: 8 }, (_, i) => {
    const start = addDays(mondayThisWeek, (i - 7) * 7);
    return { label: `Week of ${shortDate(start)}`, start, end: addDays(start, 7) };
  });
  const monthly = Array.from({ length: 6 }, (_, i) => {
    const start = new Date(now.getFullYear(), now.getMonth() - (5 - i), 1);
    return { label: start.toLocaleDateString('en-GB', { month: 'short', year: '2-digit' }), start, end: new Date(start.getFullYear(), start.getMonth() + 1, 1) };
  });

  const since = new Date(Math.min(daily[0].start, weekly[0].start, monthly[0].start));
  const [recent, categories, resolution, crowdLogs, statusCounts] = await Promise.all([
    Incident.find({ createdAt: { $gte: since } }).select('createdAt status').lean(),
    Incident.aggregate([{ $group: { _id: '$category', count: { $sum: 1 } } }]),
    Incident.find({ status: 'Resolved', resolvedAt: { $exists: true } }).select('createdAt resolvedAt').lean(),
    CrowdDetectionLog.find().sort({ createdAt: -1 }).limit(12).select('createdAt peakCount threshold status videoName').lean(),
    Incident.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
  ]);

  res.json({
    daily: bucketise(recent, daily),
    weekly: bucketise(recent, weekly),
    monthly: bucketise(recent, monthly),
    categories: categories.map((c) => ({ category: c._id, label: CATEGORY_LABELS[c._id] || c._id, count: c.count })),
    statusCounts: Object.fromEntries(statusCounts.map((s) => [s._id, s.count])),
    avgResolutionHours: resolution.length ? Math.round((resolution.reduce((sum, i) => sum + (i.resolvedAt - i.createdAt), 0) / resolution.length / 36e5) * 10) / 10 : null,
    resolvedCount: resolution.length,
    crowdHistory: crowdLogs.reverse().map((l) => ({ label: shortDate(l.createdAt), peak: l.peakCount, threshold: l.threshold, status: l.status, video: l.videoName })),
  });
});

exports.listUsers = asyncHandler(async (req, res) => {
  const { page, limit, skip } = buildPagination(req.query, 10, 100);
  const filter = {};
  if (req.query.role) filter.role = req.query.role;
  if (req.query.q && req.query.q.trim()) {
    const rx = new RegExp(escapeRegex(req.query.q.trim()), 'i');
    filter.$or = [{ name: rx }, { email: rx }, { phone: rx }];
  }
  const [users, total] = await Promise.all([
    User.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
    User.countDocuments(filter),
  ]);
  const counts = await Incident.aggregate([
    { $match: { tourist: { $in: users.map((u) => u._id) } } },
    { $group: { _id: '$tourist', count: { $sum: 1 } } },
  ]);
  const byUser = Object.fromEntries(counts.map((c) => [String(c._id), c.count]));
  const items = users.map(({ password, __v, ...u }) => ({ ...u, incidentCount: byUser[String(u._id)] || 0 }));
  res.json({ items, total, page, pages: Math.ceil(total / limit) || 1 });
});

exports.createAdmin = asyncHandler(async (req, res) => {
  const { name, email, phone, password } = req.body;
  if (await User.findOne({ email })) {
    throw new HttpError(409, 'An account with this email already exists.');
  }
  const user = await User.create({ name, email, phone, password, role: 'admin', isActive: true });
  res.status(201).json({ user });
});

exports.setUserActive = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id);
  if (!user) throw new HttpError(404, 'User not found.');
  if (user.role === 'admin') throw new HttpError(400, 'Administrator accounts cannot be deactivated here.');
  user.isActive = req.body.isActive;
  await user.save();
  res.json({ user });
});

exports.report = asyncHandler(async (req, res) => {
  const { type } = req.params;
  const range = {};
  if (req.query.from) range.$gte = new Date(req.query.from);
  if (req.query.to) range.$lte = new Date(`${req.query.to}T23:59:59.999`);
  const filter = Object.keys(range).length ? { createdAt: range } : {};
  const team = (r) => r.assignedTeam?.name || '';
  const where = (r) => (r.location?.lat !== undefined ? `${r.location.lat},${r.location.lng}` : '');

  let csv;
  if (type === 'incidents') {
    const rows = await Incident.find(filter).populate('tourist', 'name email phone').populate('assignedTeam', 'name').sort({ createdAt: -1 });
    csv = toCSV(rows, [
      { label: 'Reported at', value: (r) => r.createdAt },
      { label: 'Category', value: (r) => CATEGORY_LABELS[r.category] },
      { label: 'Status', value: (r) => r.status },
      { label: 'Tourist', value: (r) => r.tourist?.name },
      { label: 'Phone', value: (r) => r.tourist?.phone },
      { label: 'Description', value: (r) => r.description },
      { label: 'Address', value: (r) => r.location?.address },
      { label: 'GPS (lat,lng)', value: where },
      { label: 'Assigned team', value: team },
      { label: 'Resolved at', value: (r) => r.resolvedAt },
    ]);
  } else if (type === 'sos') {
    const rows = await SOSAlert.find(filter).populate('tourist', 'name phone').populate('assignedTeam', 'name').sort({ createdAt: -1 });
    csv = toCSV(rows, [
      { label: 'Sent at', value: (r) => r.createdAt },
      { label: 'Tourist', value: (r) => r.tourist?.name },
      { label: 'Phone', value: (r) => r.tourist?.phone },
      { label: 'Status', value: (r) => r.status },
      { label: 'GPS (lat,lng)', value: where },
      { label: 'Message', value: (r) => r.message },
      { label: 'Assigned team', value: team },
      { label: 'Resolved at', value: (r) => r.resolvedAt },
    ]);
  } else if (type === 'crowd') {
    const rows = await CrowdDetectionLog.find(filter).sort({ createdAt: -1 });
    csv = toCSV(rows, [
      { label: 'Analysed at', value: (r) => r.createdAt },
      { label: 'Video', value: (r) => r.videoName },
      { label: 'Peak count', value: (r) => r.peakCount },
      { label: 'Average count', value: (r) => r.averageCount },
      { label: 'Threshold', value: (r) => r.threshold },
      { label: 'Status', value: (r) => r.status },
      { label: 'Admin review', value: (r) => r.reviewStatus },
    ]);
  } else {
    throw new HttpError(400, 'Unknown report type.');
  }

  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', `attachment; filename="safeyatra-${type}-report.csv"`);
  res.send(`\uFEFF${csv}`); // BOM so Excel reads UTF-8 correctly
});
