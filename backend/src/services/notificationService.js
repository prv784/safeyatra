const Notification = require('../models/Notification');
const User = require('../models/User');
const { sendEmail } = require('./emailService');

let io = null;
const setIO = (instance) => {
  io = instance;
};

const emitToAdmins = (event, payload) => io && io.to('admins').emit(event, payload);
const emitToUser = (userId, event, payload) => io && io.to(`user:${userId}`).emit(event, payload);

// Saves one notification and pushes it live. Returns null when the same
// notification (same dedupeKey) was already sent to that user.
async function deliver(userId, { type, title, message, link, dedupeKey }) {
  try {
    const note = await Notification.create({ user: userId, type, title, message, link, dedupeKey });
    emitToUser(userId, 'notification', note);
    return note;
  } catch (err) {
    if (err.code === 11000) return null;
    throw err;
  }
}

async function notifyAdmins(payload, { email = false } = {}) {
  const admins = await User.find({ role: 'admin', isActive: true }).select('email');
  const created = [];
  for (const admin of admins) {
    const note = await deliver(admin._id, payload);
    if (note) created.push(note);
  }
  if (created.length && email) {
    sendEmail({ to: admins.map((a) => a.email), subject: payload.title, text: payload.message });
  }
  return created;
}

async function notifyUser(userId, payload, { email = false } = {}) {
  const note = await deliver(userId, payload);
  if (note && email) {
    const user = await User.findById(userId).select('email');
    if (user) sendEmail({ to: user.email, subject: payload.title, text: payload.message });
  }
  return note;
}

module.exports = { setIO, emitToAdmins, emitToUser, notifyAdmins, notifyUser };
