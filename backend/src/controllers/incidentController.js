const path = require('path');
const Incident = require('../models/Incident');
const User = require('../models/User');
const ResponseTeam = require('../models/ResponseTeam');
const HttpError = require('../utils/HttpError');
const asyncHandler = require('../utils/asyncHandler');
const { escapeRegex, buildPagination, toNumberOrUndefined } = require('../utils/helpers');
const notifier = require('../services/notificationService');
const { dirs } = require('../middleware/upload');
const { CATEGORY_LABELS, EMERGENCY_CATEGORIES } = require('../constants');

const withRelations = (query) =>
  query
    .populate('tourist', 'name email phone emergencyContact')
    .populate('assignedTeam', 'name type phone')
    .populate('adminNotes.by', 'name');

exports.createIncident = asyncHandler(async (req, res) => {
  const { category, description, incidentTime, address } = req.body;
  const lat = toNumberOrUndefined(req.body.lat);
  const lng = toNumberOrUndefined(req.body.lng);

  const incident = await Incident.create({
    tourist: req.user._id,
    category,
    description,
    incidentTime: incidentTime || new Date(),
    location: { lat, lng, address },
    image: req.file ? req.file.filename : undefined,
    statusHistory: [{ status: 'Pending', by: req.user._id }],
  });

  const label = CATEGORY_LABELS[category];
  await notifier.notifyAdmins(
    {
      type: 'incident_new',
      title: `New incident: ${label}`,
      message: `${req.user.name} reported: ${description.slice(0, 140)}`,
      link: `/admin/incidents?open=${incident._id}`,
      dedupeKey: `incident:${incident._id}:new`,
    },
    { email: EMERGENCY_CATEGORIES.includes(category) }
  );
  notifier.emitToAdmins('incident:new', { id: incident._id });

  res.status(201).json({ incident });
});

exports.myIncidents = asyncHandler(async (req, res) => {
  const filter = { tourist: req.user._id };
  if (req.query.status) filter.status = req.query.status;
  const limit = Math.min(parseInt(req.query.limit, 10) || 50, 100);
  const [items, total, active] = await Promise.all([
    Incident.find(filter).select('-adminNotes').populate('assignedTeam', 'name type').sort({ createdAt: -1 }).limit(limit),
    Incident.countDocuments({ tourist: req.user._id }),
    Incident.countDocuments({ tourist: req.user._id, status: { $ne: 'Resolved' } }),
  ]);
  res.json({ items, total, active });
});

exports.listIncidents = asyncHandler(async (req, res) => {
  const { status, category, q, from, to } = req.query;
  const { page, limit, skip } = buildPagination(req.query);
  const filter = {};
  if (status) filter.status = status;
  if (category) filter.category = category;
  if (from || to) {
    filter.createdAt = {};
    if (from) filter.createdAt.$gte = new Date(from);
    if (to) filter.createdAt.$lte = new Date(`${to}T23:59:59.999`);
  }
  if (q && q.trim()) {
    const rx = new RegExp(escapeRegex(q.trim()), 'i');
    const touristIds = await User.find({ $or: [{ name: rx }, { email: rx }] }).distinct('_id');
    filter.$or = [{ description: rx }, { 'location.address': rx }, { tourist: { $in: touristIds } }];
  }
  const [items, total] = await Promise.all([
    withRelations(Incident.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit)),
    Incident.countDocuments(filter),
  ]);
  res.json({ items, total, page, pages: Math.ceil(total / limit) || 1 });
});

async function loadForViewer(req) {
  const isAdmin = req.user.role === 'admin';
  const query = Incident.findById(req.params.id);
  const incident = await (isAdmin ? withRelations(query) : query.select('-adminNotes').populate('assignedTeam', 'name type phone'));
  if (!incident) throw new HttpError(404, 'Incident not found.');
  const ownerId = incident.tourist._id || incident.tourist;
  if (!isAdmin && String(ownerId) !== String(req.user._id)) throw new HttpError(404, 'Incident not found.');
  return incident;
}

exports.getIncident = asyncHandler(async (req, res) => {
  res.json({ incident: await loadForViewer(req) });
});

// Images are private: only the reporter and administrators can open them.
exports.getIncidentImage = asyncHandler(async (req, res) => {
  const incident = await loadForViewer(req);
  if (!incident.image) throw new HttpError(404, 'No image was attached.');
  res.sendFile(path.join(dirs.incidents, path.basename(incident.image)));
});

exports.updateIncident = asyncHandler(async (req, res) => {
  const incident = await Incident.findById(req.params.id);
  if (!incident) throw new HttpError(404, 'Incident not found.');
  const { status, assignedTeam, note } = req.body;

  if (assignedTeam !== undefined) {
    if (assignedTeam === '' || assignedTeam === null) {
      incident.assignedTeam = undefined;
    } else {
      const team = await ResponseTeam.findById(assignedTeam);
      if (!team) throw new HttpError(404, 'That response team does not exist.');
      incident.assignedTeam = team._id;
    }
  }

  let nextStatus = status || incident.status;
  // Choosing a team on a new incident is the same as assigning it.
  if (!status && incident.assignedTeam && ['Pending', 'Under Review'].includes(incident.status) && assignedTeam) nextStatus = 'Assigned';
  if (nextStatus === 'Assigned' && !incident.assignedTeam) throw new HttpError(400, 'Choose a response team before setting the status to Assigned.');

  const changed = nextStatus !== incident.status;
  if (changed) {
    incident.status = nextStatus;
    incident.statusHistory.push({ status: nextStatus, by: req.user._id });
    incident.resolvedAt = nextStatus === 'Resolved' ? new Date() : undefined;
  }
  if (note && note.trim()) incident.adminNotes.push({ text: note.trim(), by: req.user._id });
  await incident.save();

  if (changed) {
    await notifier.notifyUser(
      incident.tourist,
      {
        type: 'incident_update',
        title: `Incident ${nextStatus.toLowerCase()}`,
        message: `Your ${CATEGORY_LABELS[incident.category].toLowerCase()} report is now: ${nextStatus}.`,
        link: `/incidents?open=${incident._id}`,
        dedupeKey: `incident:${incident._id}:${nextStatus}:${incident.statusHistory.length}`,
      },
      { email: ['Assigned', 'Resolved'].includes(nextStatus) }
    );
  }
  notifier.emitToUser(incident.tourist, 'incident:updated', { id: incident._id });
  notifier.emitToAdmins('incident:updated', { id: incident._id });

  res.json({ incident: await withRelations(Incident.findById(incident._id)) });
});

