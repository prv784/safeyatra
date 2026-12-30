const router = require('express').Router();
const { body } = require('express-validator');
const rateLimit = require('express-rate-limit');
const validate = require('../middleware/validate');
const { protect } = require('../middleware/auth');
const { chat } = require('../controllers/chatController');

const limiter = rateLimit({ windowMs: 60 * 1000, max: 15, message: { message: 'You are sending messages too quickly. Wait a moment and try again.' } });

router.post(
  '/',
  protect,
  limiter,
  [
    body('message').trim().isLength({ min: 1, max: 1000 }).withMessage('Type a message of up to 1000 characters.'),
    body('history').optional().isArray({ max: 20 }).withMessage('History is not valid.'),
    body('history.*.role').optional().isIn(['user', 'assistant']),
    body('history.*.text').optional().isString().isLength({ max: 2000 }),
  ],
  validate,
  chat
);

module.exports = router;
