const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const config = require('../config');
const User = require('../models/User');
const EmailOtp = require('../models/EmailOtp');
const { sendEmail } = require('../services/emailService');
const HttpError = require('../utils/HttpError');
const asyncHandler = require('../utils/asyncHandler');

const OTP_TTL_MS = 10 * 60 * 1000;
const OTP_COOLDOWN_MS = 30 * 1000;
const MAX_OTP_ATTEMPTS = 5;

const signToken = (user) => jwt.sign({ id: user._id, role: user.role }, config.jwtSecret, { expiresIn: '7d' });

async function issueOtp({ email, purpose, subject, textFor }) {
  const existing = await EmailOtp.findOne({ email, purpose });
  if (existing && Date.now() - existing.lastSentAt.getTime() < OTP_COOLDOWN_MS) {
    throw new HttpError(429, 'Please wait 30 seconds before requesting another OTP.');
  }

  const otp = String(crypto.randomInt(100000, 1000000));
  const now = new Date();
  await EmailOtp.findOneAndUpdate(
    { email, purpose },
    {
      email,
      purpose,
      otpHash: EmailOtp.hashOtp(email, otp, purpose),
      attempts: 0,
      lastSentAt: now,
      expiresAt: new Date(now.getTime() + OTP_TTL_MS),
    },
    { upsert: true, new: true }
  );

  const sent = await sendEmail({ to: email, subject, text: textFor(otp) });
  if (!sent && config.email.enabled) {
    await EmailOtp.deleteOne({ email, purpose });
    const hint =
      config.email.provider === 'resend'
        ? 'Check RESEND_API_KEY and RESEND_FROM settings.'
        : 'Check EMAIL_USER / EMAIL_PASS (Gmail requires a valid App Password, and Render Free blocks SMTP).';
    throw new HttpError(502, `Could not send verification email. ${hint}`);
  }
  if (!config.email.enabled) {
    console.log(`[otp:${purpose}] Code for ${email}: ${otp}`);
  }
}

async function verifyAndConsumeOtp({ email, purpose, otp }) {
  const record = await EmailOtp.findOne({ email, purpose });
  if (!record || record.expiresAt < new Date()) {
    if (record) await EmailOtp.deleteOne({ _id: record._id });
    throw new HttpError(400, 'Verification OTP expired or not requested. Please request a new OTP.');
  }
  if (record.attempts >= MAX_OTP_ATTEMPTS) {
    await EmailOtp.deleteOne({ _id: record._id });
    throw new HttpError(429, 'Too many incorrect OTP attempts. Please request a new OTP.');
  }

  const expected = Buffer.from(record.otpHash, 'hex');
  const actual = Buffer.from(EmailOtp.hashOtp(email, otp, purpose), 'hex');
  if (expected.length !== actual.length || !crypto.timingSafeEqual(expected, actual)) {
    record.attempts += 1;
    await record.save();
    throw new HttpError(400, 'Incorrect verification OTP.');
  }

  await EmailOtp.deleteOne({ _id: record._id });
}

exports.sendOtp = asyncHandler(async (req, res) => {
  const { email } = req.body;
  if (await User.findOne({ email })) throw new HttpError(409, 'An account with this email already exists.');

  await issueOtp({
    email,
    purpose: 'register',
    subject: 'SafeYatra Email Verification OTP',
    textFor: (otp) =>
      `Your SafeYatra email verification OTP is: ${otp}\n\nThis code expires in 10 minutes. If you did not try to create a SafeYatra account, you can ignore this email.`,
  });

  res.json({ message: 'Verification OTP sent to your email.' });
});

exports.register = asyncHandler(async (req, res) => {
  const { name, email, phone, password, otp } = req.body;
  if (await User.findOne({ email })) throw new HttpError(409, 'An account with this email already exists.');

  await verifyAndConsumeOtp({ email, purpose: 'register', otp });

  // The role is always "tourist" here. Admins are created from the command line.
  const user = await User.create({ name, email, phone, password, role: 'tourist' });
  res.status(201).json({ token: signToken(user), user });
});

exports.forgotPassword = asyncHandler(async (req, res) => {
  const { email } = req.body;
  const user = await User.findOne({ email });
  if (!user) throw new HttpError(404, 'No account found with this email address.');
  if (!user.isActive) throw new HttpError(403, 'This account has been deactivated.');

  await issueOtp({
    email,
    purpose: 'reset',
    subject: 'SafeYatra Password Reset OTP',
    textFor: (otp) =>
      `Your SafeYatra password reset OTP is: ${otp}\n\nThis code expires in 10 minutes. If you did not request a password reset, you can ignore this email.`,
  });

  res.json({ message: 'Password reset OTP sent to your email.' });
});

exports.verifyResetOtp = asyncHandler(async (req, res) => {
  const { email, otp } = req.body;
  const user = await User.findOne({ email }).select('+password');
  if (!user) throw new HttpError(404, 'No account found with this email address.');
  if (!user.isActive) throw new HttpError(403, 'This account has been deactivated.');

  await verifyAndConsumeOtp({ email, purpose: 'reset', otp });

  // Including a slice of the current password hash ensures the reset token can only be used once.
  const resetToken = jwt.sign(
    { id: user._id, purpose: 'password_reset', pw: user.password.slice(-10) },
    config.jwtSecret,
    { expiresIn: '10m' }
  );
  res.json({ resetToken });
});

exports.resetPassword = asyncHandler(async (req, res) => {
  const { resetToken, newPassword } = req.body;
  let payload;
  try {
    payload = jwt.verify(resetToken, config.jwtSecret);
  } catch {
    throw new HttpError(400, 'Reset session expired. Please request a new OTP.');
  }
  if (payload.purpose !== 'password_reset') throw new HttpError(400, 'Invalid reset token.');

  const user = await User.findById(payload.id).select('+password');
  if (!user || !user.isActive || payload.pw !== user.password.slice(-10)) {
    throw new HttpError(400, 'Reset session expired or already used. Please request a new OTP.');
  }

  user.password = newPassword;
  await user.save();
  res.json({ message: 'Password updated successfully. You can now log in.' });
});

exports.changePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body;
  const user = await User.findById(req.user._id).select('+password');
  if (!user || !(await user.comparePassword(currentPassword))) {
    throw new HttpError(400, 'Current password is incorrect.');
  }
  if (currentPassword === newPassword) {
    throw new HttpError(400, 'New password must be different from your current password.');
  }

  user.password = newPassword;
  await user.save();
  res.json({ message: 'Password changed successfully.' });
});

async function verifyCredentials(email, password) {
  const user = await User.findOne({ email }).select('+password');
  if (!user || !(await user.comparePassword(password))) throw new HttpError(401, 'Incorrect email or password.');
  if (!user.isActive) throw new HttpError(403, 'This account has been deactivated.');
  return user;
}

exports.login = asyncHandler(async (req, res) => {
  const user = await verifyCredentials(req.body.email, req.body.password);
  res.json({ token: signToken(user), user });
});

exports.adminLogin = asyncHandler(async (req, res) => {
  const user = await verifyCredentials(req.body.email, req.body.password);
  if (user.role !== 'admin') throw new HttpError(403, 'Administrator access is required for this portal.');
  res.json({ token: signToken(user), user });
});

exports.me = (req, res) => res.json({ user: req.user });

exports.updateMe = asyncHandler(async (req, res) => {
  const { name, phone, emergencyContact } = req.body;
  if (name) req.user.name = name;
  if (phone) req.user.phone = phone;
  if (emergencyContact) req.user.emergencyContact = { name: emergencyContact.name, phone: emergencyContact.phone };
  await req.user.save();
  res.json({ user: req.user });
});
