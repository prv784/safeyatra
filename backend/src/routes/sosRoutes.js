const router = require('express').Router();
const { body, param } = require('express-validator');
const validate = require('../middleware/validate');
const { protect, restrictTo } = require('../middleware/auth');
const ctrl = require('../controllers/sosController');

const idRule = param('id').isMongoId().withMessage('Invalid SOS ID.');

router.use(protect);
router.post(
  '/',
  restrictTo('tourist'),
  [
    body('lat').optional({ checkFalsy: true }).isFloat({ min: -90, max: 90 }).withMessage('Latitude is not valid.'),
    body('lng').optional({ checkFalsy: true }).isFloat({ min: -180, max: 180 }).withMessage('Longitude is not valid.'),
    body('accuracy').optional({ checkFalsy: true }).isFloat({ min: 0 }),
    body('message').optional().trim().isLength({ max: 300 }).withMessage('The message can be up to 300 characters.'),
  ],
  validate,
  ctrl.createSOS
);
router.get('/mine', restrictTo('tourist'), ctrl.mySOS);
router.patch('/:id/cancel', restrictTo('tourist'), idRule, validate, ctrl.cancelSOS);
router.get('/', restrictTo('admin'), ctrl.listSOS);
router.patch(
  '/:id',
  restrictTo('admin'),
  [
    idRule,
    body('status').optional().isIn(['Acknowledged', 'Resolved']).withMessage('Status must be Acknowledged or Resolved.'),
    body('assignedTeam').optional({ values: 'null' }).custom((v) => v === '' || /^[a-f\d]{24}$/i.test(v)).withMessage('Invalid response team.'),
    body('adminNote').optional().trim().isLength({ max: 500 }),
  ],
  validate,
  ctrl.updateSOS
);

module.exports = router;
