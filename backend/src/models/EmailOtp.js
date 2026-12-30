const crypto = require('crypto');
const mongoose = require('mongoose');
const config = require('../config');

const emailOtpSchema = new mongoose.Schema({
  email: { type: String, required: true, lowercase: true, trim: true },
  purpose: { type: String, enum: ['register', 'reset'], default: 'register' },
  otpHash: { type: String, required: true },
  attempts: { type: Number, default: 0 },
  lastSentAt: { type: Date, required: true },
  expiresAt: { type: Date, required: true },
});

emailOtpSchema.index({ email: 1, purpose: 1 }, { unique: true });
emailOtpSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

emailOtpSchema.statics.hashOtp = function hashOtp(email, otp, purpose = 'register') {
  return crypto
    .createHash('sha256')
    .update(`${purpose}:${String(email).toLowerCase().trim()}:${String(otp).trim()}:${config.jwtSecret}`)
    .digest('hex');
};

module.exports = mongoose.model('EmailOtp', emailOtpSchema);
