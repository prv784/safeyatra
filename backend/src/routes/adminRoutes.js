const router = require('express').Router();
const { body, param } = require('express-validator');
const validate = require('../middleware/validate');
const { protect, restrictTo } = require('../middleware/auth');
const ctrl = require('../controllers/adminController');

router.use(protect, restrictTo('admin'));
router.get('/stats', ctrl.stats);
router.get('/analytics', ctrl.analytics);
router.get('/users', ctrl.listUsers);
router.post(
  '/users',
  [
    body('name').trim().isLength({ min: 2, max: 80 }).withMessage('Enter full name (2-80 characters).'),
    body('email').trim().toLowerCase().isEmail().withMessage('Enter a valid email address.'),
    body('phone').trim().matches(/^\+?[0-9\s-]{8,15}$/).withMessage('Enter a valid phone number.'),
    body('password')
      .isLength({ min: 8, max: 72 }).withMessage('Password must be at least 8 characters.')
      .matches(/[A-Za-z]/).withMessage('Password must include a letter.')
      .matches(/\d/).withMessage('Password must include a number.'),
  ],
  validate,
  ctrl.createAdmin
);
router.patch('/users/:id', param('id').isMongoId(), body('isActive').isBoolean().withMessage('isActive must be true or false.').toBoolean(), validate, ctrl.setUserActive);
router.get('/reports/:type', param('type').isIn(['incidents', 'sos', 'crowd']).withMessage('Unknown report type.'), validate, ctrl.report);

module.exports = router;
