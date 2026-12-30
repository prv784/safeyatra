const router = require('express').Router();
const { body, param } = require('express-validator');
const validate = require('../middleware/validate');
const { protect, restrictTo } = require('../middleware/auth');
const { uploadIncidentImage, verifyImageSignature } = require('../middleware/upload');
const { CATEGORIES, INCIDENT_STATUSES } = require('../constants');
const ctrl = require('../controllers/incidentController');

const idRule = param('id').isMongoId().withMessage('Invalid incident ID.');

const createRules = [
  body('category').isIn(CATEGORIES).withMessage('Choose an incident category.'),
  body('description').trim().isLength({ min: 10, max: 1000 }).withMessage('Describe what happened in 10 to 1000 characters.'),
  body('incidentTime')
    .optional({ checkFalsy: true })
    .isISO8601().withMessage('Enter a valid date and time.')
    .custom((v) => new Date(v).getTime() <= Date.now() + 5 * 60 * 1000).withMessage('The incident time cannot be in the future.'),
  body('lat').optional({ checkFalsy: true }).isFloat({ min: -90, max: 90 }).withMessage('Latitude is not valid.'),
  body('lng').optional({ checkFalsy: true }).isFloat({ min: -180, max: 180 }).withMessage('Longitude is not valid.'),
  body('address').optional().trim().isLength({ max: 200 }).withMessage('Address is too long.'),
  body().custom((b) => Boolean((b.address && b.address.trim()) || (b.lat && b.lng)))
    .withMessage('Add a location: use GPS, pick a point on the map, or type an address.'),
];

const updateRules = [
  idRule,
  body('status').optional().isIn(INCIDENT_STATUSES).withMessage('Invalid status.'),
  body('assignedTeam').optional({ values: 'null' }).custom((v) => v === '' || /^[a-f\d]{24}$/i.test(v)).withMessage('Invalid response team.'),
  body('note').optional().trim().isLength({ max: 500 }).withMessage('Notes can be up to 500 characters.'),
];

router.use(protect);
// multer must run before the validators so they can read the form fields
router.post('/', restrictTo('tourist'), uploadIncidentImage, verifyImageSignature, createRules, validate, ctrl.createIncident);
router.get('/mine', restrictTo('tourist'), ctrl.myIncidents);
router.get('/', restrictTo('admin'), ctrl.listIncidents);
router.get('/:id', idRule, validate, ctrl.getIncident);
router.get('/:id/image', idRule, validate, ctrl.getIncidentImage);
router.patch('/:id', restrictTo('admin'), updateRules, validate, ctrl.updateIncident);

module.exports = router;
