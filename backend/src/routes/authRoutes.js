const router = require('express').Router();
const { body } = require('express-validator');
const validate = require('../middleware/validate');
const { protect } = require('../middleware/auth');
const ctrl = require('../controllers/authController');

const emailRule = () => body('email').trim().toLowerCase().isEmail().withMessage('Enter a valid email address.');
const phoneRule = (chain) => chain.trim().matches(/^\+?[0-9\s-]{8,15}$/).withMessage('Enter a valid phone number.');
const otpRule = () => body('otp').trim().matches(/^\d{6}$/).withMessage('Enter the 6-digit OTP sent to your email.');
const passwordRule = (field = 'password') =>
  body(field)
    .isLength({ min: 8, max: 72 }).withMessage('Password must be at least 8 characters.')
    .matches(/[A-Za-z]/).withMessage('Password must include a letter.')
    .matches(/\d/).withMessage('Password must include a number.');

router.post('/send-otp', [emailRule()], validate, ctrl.sendOtp);

router.post(
  '/register',
  [
    body('name').trim().isLength({ min: 2, max: 80 }).withMessage('Enter your full name.'),
    emailRule(),
    phoneRule(body('phone')),
    passwordRule('password'),
    otpRule(),
  ],
  validate,
  ctrl.register
);

const loginRules = [emailRule(), body('password').notEmpty().withMessage('Enter your password.')];

router.post('/login', loginRules, validate, ctrl.login);
router.post('/admin/login', loginRules, validate, ctrl.adminLogin);

router.post('/forgot-password', [emailRule()], validate, ctrl.forgotPassword);
router.post('/verify-reset-otp', [emailRule(), otpRule()], validate, ctrl.verifyResetOtp);
router.post('/reset-password', [body('resetToken').notEmpty().withMessage('Missing reset token.'), passwordRule('newPassword')], validate, ctrl.resetPassword);

router.post(
  '/change-password',
  protect,
  [body('currentPassword').notEmpty().withMessage('Enter your current password.'), passwordRule('newPassword')],
  validate,
  ctrl.changePassword
);

router.get('/me', protect, ctrl.me);

router.patch(
  '/me',
  protect,
  [
    body('name').optional().trim().isLength({ min: 2, max: 80 }).withMessage('Enter your full name.'),
    phoneRule(body('phone').optional()),
    body('emergencyContact.name').optional({ checkFalsy: true }).trim().isLength({ max: 80 }),
    body('emergencyContact.phone').optional({ checkFalsy: true }).trim().matches(/^\+?[0-9\s-]{8,15}$/).withMessage('Enter a valid emergency contact number.'),
  ],
  validate,
  ctrl.updateMe
);

module.exports = router;
