const config = require('../config');
const asyncHandler = require('../utils/asyncHandler');
const { askGemini, fallbackReply } = require('../services/geminiService');

exports.chat = asyncHandler(async (req, res) => {
  const { message } = req.body;
  const history = (req.body.history || []).slice(-10);

  if (config.gemini.apiKey) {
    try {
      return res.json({ reply: await askGemini(history, message), source: 'gemini' });
    } catch (err) {
      console.error('[gemini]', err.message);
    }
  }
  res.json({ reply: fallbackReply(message), source: 'offline' });
});
