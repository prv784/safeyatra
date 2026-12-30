const SOSAlert = require('../models/SOSAlert');
const ResponseTeam = require('../models/ResponseTeam');
const HttpError = require('../utils/HttpError');
const asyncHandler = require('../utils/asyncHandler');
const { buildPagination, toNumberOrUndefined } = require('../utils/helpers');
const notifier = require('../services/notificationService');

const OPEN = ['Active', 'Acknowledged'];
const withRelations = (q) => q.populate('tourist', 'name email phone emergencyContact').populate('assignedTeam', 'name type phone');

exports.createSOS = asyncHandler(async (req, res) => {
  const existing = await SOSAlert.findOne({ tourist: req.user._id, status: { $in: OPEN } });
  if (existing) {
    return res.status(409).json({ message: 'You already have an active SOS. Help has been notified.', alert: existing });
  }

  const lat = toNumberOrUndefined(req.body.lat);
  const lng = toNumberOrUndefined(req.body.lng);
  const hasLocation = lat !== undefined && lng !== undefined;
  const alert = await SOSAlert.create({
    tourist: req.user._id,
    location: hasLocation ? { lat, lng, accuracy: toNumberOrUndefined(req.body.accuracy) } : undefined,
    message: req.body.message,
  });

  const where = hasLocation
    ? `Location: https://www.openstreetmap.org/?mlat=${lat}&mlon=${lng}#map=17/${lat}/${lng}`
    : 'Location was not shared.';
  const contact = req.user.emergencyContact?.phone ? `\nEmergency contact: ${req.user.emergencyContact.name || ''} ${req.user.emergencyContact.phone}` : '';
  await notifier.notifyAdmins(
    {
      type: 'sos',
      title: `SOS from ${req.user.name}`,
      message: `${req.user.name} (${req.user.phone}) needs help.\n${where}${contact}${req.body.message ? `\nMessage: ${req.body.message}` : ''}`,
      link: '/admin/sos',
      dedupeKey: `sos:${alert._id}:new`,
    },
    { email: true }
  );
  notifier.emitToAdmins('sos:new', { id: alert._id });
  res.status(201).json({ alert });
});

exports.mySOS = asyncHandler(async (req, res) => {
  const filter = { tourist: req.user._id };
  if (req.query.active === 'true') filter.status = { $in: OPEN };
  const items = await SOSAlert.find(filter).populate('assignedTeam', 'name phone').sort({ createdAt: -1 }).limit(20);
  res.json({ items });
});

exports.cancelSOS = asyncHandler(async (req, res) => {
  const alert = await SOSAlert.findOne({ _id: req.params.id, tourist: req.user._id });
  if (!alert) throw new HttpError(404, 'SOS alert not found.');
  if (!OPEN.includes(alert.status)) throw new HttpError(400, `This SOS is already ${alert.status.toLowerCase()}.`);
  alert.status = 'Cancelled';
  alert.cancelledAt = new Date();
  await alert.save();

  await notifier.notifyAdmins({
    type: 'sos_update',
    title: `SOS cancelled by ${req.user.name}`,
    message: `${req.user.name} cancelled their SOS alert. It was marked as accidental or no longer needed.`,
    link: '/admin/sos',
    dedupeKey: `sos:${alert._id}:cancelled`,
  });
  notifier.emitToAdmins('sos:updated', { id: alert._id });
  notifier.emitToUser(req.user._id, 'sos:updated', { id: alert._id });
  res.json({ alert });
});

exports.listSOS = asyncHandler(async (req, res) => {
  const { page, limit, skip } = buildPagination(req.query, 20);
  const filter = {};
  if (req.query.status === 'open') filter.status = { $in: OPEN };
  else if (req.query.status) filter.status = req.query.status;
  const [items, total] = await Promise.all([
    withRelations(SOSAlert.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit)),
    SOSAlert.countDocuments(filter),
  ]);
  res.json({ items, total, page, pages: Math.ceil(total / limit) || 1 });
});

exports.updateSOS = asyncHandler(async (req, res) => {
  const alert = await SOSAlert.findById(req.params.id);
  if (!alert) throw new HttpError(404, 'SOS alert not found.');
  if (alert.status === 'Cancelled') throw new HttpError(400, 'This SOS was cancelled by the tourist.');
  const { status, assignedTeam, adminNote } = req.body;

  if (assignedTeam !== undefined) {
    if (assignedTeam) {
      if (!(await ResponseTeam.exists({ _id: assignedTeam }))) throw new HttpError(404, 'That response team does not exist.');
      alert.assignedTeam = assignedTeam;
    } else {
      alert.assignedTeam = undefined;
    }
  }
  if (adminNote !== undefined) alert.adminNote = adminNote;

  const changed = status && status !== alert.status;
  if (changed) {
    alert.status = status;
    if (status === 'Acknowledged') alert.acknowledgedAt = new Date();
    if (status === 'Resolved') alert.resolvedAt = new Date();
  }
  await alert.save();

  if (changed) {
    await notifier.notifyUser(
      alert.tourist,
      {
        type: 'sos_update',
        title: status === 'Acknowledged' ? 'Help is on the way' : 'Your SOS has been resolved',
        message: status === 'Acknowledged' ? 'An administrator has seen your SOS and is arranging help. Stay where you are if it is safe.' : 'Your SOS alert was marked as resolved.',
        link: '/dashboard',
        dedupeKey: `sos:${alert._id}:${status}`,
      },
      { email: true }
    );
  }
  notifier.emitToUser(alert.tourist, 'sos:updated', { id: alert._id });
  notifier.emitToAdmins('sos:updated', { id: alert._id });
  res.json({ alert: await withRelations(SOSAlert.findById(alert._id)) });
});
