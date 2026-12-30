const router = require('express').Router();
const { body, param } = require('express-validator');
const validate = require('../middleware/validate');
const { protect, restrictTo } = require('../middleware/auth');
const { uploadVideo } = require('../middleware/upload');
const ctrl = require('../controllers/surveillanceController');

const idRule = param('id').isMongoId().withMessage('Invalid record ID.');

// Authenticated through a short-lived media token in the query string
router.get('/logs/:id/media/:kind', idRule, param('kind').isIn(['video', 'snapshot']), validate, ctrl.media);

router.use(protect, restrictTo('admin'));
router.post(
  '/analyze',
  uploadVideo,
  body('threshold').isInt({ min: 1, max: 10000 }).withMessage('The crowd threshold must be a whole number from 1 to 10000.'),
  validate,
  ctrl.analyze
);
router.get('/logs', ctrl.listLogs);
router.get('/logs/:id', idRule, validate, ctrl.getLog);
router.get('/logs/:id/media-token', idRule, validate, ctrl.mediaToken);
router.patch('/logs/:id/review', idRule, body('reviewStatus').isIn(['pending', 'confirmed', 'false_alarm']).withMessage('Invalid review status.'), validate, ctrl.reviewLog);
router.delete('/logs/:id', idRule, validate, ctrl.deleteLog);

module.exports = router;
