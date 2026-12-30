const jwt = require('jsonwebtoken');
const config = require('../config');
const User = require('../models/User');
const HttpError = require('../utils/HttpError');
const asyncHandler = require('../utils/asyncHandler');

// Used by both the HTTP middleware and the Socket.IO handshake.
async function userFromToken(token) {
  if (!token) throw new HttpError(401, 'Please log in to continue.');
  let payload;
  try {
    payload = jwt.verify(token, config.jwtSecret);
  } catch {
    throw new HttpError(401, 'Your session has expired. Please log in again.');
  }
  const user = await User.findById(payload.id);
  if (!user || !user.isActive) throw new HttpError(401, 'This account is no longer available.');
  return user;
}

const protect = asyncHandler(async (req, res, next) => {
  const header = req.headers.authorization || '';
  req.user = await userFromToken(header.startsWith('Bearer ') ? header.slice(7) : null);
  next();
});

const restrictTo = (...roles) => (req, res, next) => {
  if (!roles.includes(req.user.role)) throw new HttpError(403, 'You do not have permission to do that.');
  next();
};

module.exports = { protect, restrictTo, userFromToken };
