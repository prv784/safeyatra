const router = require('express').Router();
const { body, param } = require('express-validator');
const validate = require('../middleware/validate');
const { protect, restrictTo } = require('../middleware/auth');
const { TEAM_TYPES } = require('../constants');
const ctrl = require('../controllers/teamController');

const idRule = param('id').isMongoId().withMessage('Invalid team ID.');
const rules = (required) => {
  const opt = (chain) => (required ? chain : chain.optional());
  return [
    opt(body('name').trim().isLength({ min: 2, max: 80 })).withMessage('Enter a team name (2 to 80 characters).'),
    body('type').optional().isIn(TEAM_TYPES).withMessage('Choose a valid team type.'),
    opt(body('phone').trim().matches(/^\+?[0-9\s-]{3,20}$/)).withMessage('Enter a valid phone number.'),
    body('contactPerson').optional().trim().isLength({ max: 80 }),
    body('area').optional().trim().isLength({ max: 120 }),
    body('isAvailable').optional().isBoolean().withMessage('Availability must be true or false.'),
  ];
};

router.use(protect);
// Tourists never see teams; administrators manage them.
router.get('/', restrictTo('admin'), ctrl.listTeams);
router.post('/', restrictTo('admin'), rules(true), validate, ctrl.createTeam);
router.patch('/:id', restrictTo('admin'), idRule, rules(false), validate, ctrl.updateTeam);
router.delete('/:id', restrictTo('admin'), idRule, validate, ctrl.deleteTeam);

module.exports = router;
