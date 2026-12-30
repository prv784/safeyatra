const ResponseTeam = require('../models/ResponseTeam');
const Incident = require('../models/Incident');
const SOSAlert = require('../models/SOSAlert');
const HttpError = require('../utils/HttpError');
const asyncHandler = require('../utils/asyncHandler');

const FIELDS = ['name', 'type', 'phone', 'contactPerson', 'area', 'isAvailable'];
const pick = (body) => Object.fromEntries(FIELDS.filter((f) => body[f] !== undefined).map((f) => [f, body[f]]));

exports.listTeams = asyncHandler(async (req, res) => {
  const teams = await ResponseTeam.find().sort({ name: 1 }).lean();
  // Show how many unresolved cases each team is handling.
  for (const team of teams) {
    const [incidents, sos] = await Promise.all([
      Incident.countDocuments({ assignedTeam: team._id, status: { $ne: 'Resolved' } }),
      SOSAlert.countDocuments({ assignedTeam: team._id, status: { $in: ['Active', 'Acknowledged'] } }),
    ]);
    team.openCases = incidents + sos;
  }
  res.json({ items: teams });
});

exports.createTeam = asyncHandler(async (req, res) => {
  res.status(201).json({ team: await ResponseTeam.create(pick(req.body)) });
});

exports.updateTeam = asyncHandler(async (req, res) => {
  const team = await ResponseTeam.findByIdAndUpdate(req.params.id, pick(req.body), { new: true, runValidators: true });
  if (!team) throw new HttpError(404, 'Team not found.');
  res.json({ team });
});

exports.deleteTeam = asyncHandler(async (req, res) => {
  const [incidents, sos] = await Promise.all([
    Incident.countDocuments({ assignedTeam: req.params.id, status: { $ne: 'Resolved' } }),
    SOSAlert.countDocuments({ assignedTeam: req.params.id, status: { $in: ['Active', 'Acknowledged'] } }),
  ]);
  if (incidents + sos > 0) throw new HttpError(409, 'This team still has open cases. Reassign them before deleting the team.');
  const team = await ResponseTeam.findByIdAndDelete(req.params.id);
  if (!team) throw new HttpError(404, 'Team not found.');
  res.json({ message: 'Team deleted.' });
});
