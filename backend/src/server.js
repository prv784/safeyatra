const fs = require('fs');
const http = require('http');
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const config = require('./config'); // loads .env first
const connectDB = require('./config/db');
const { initSocket } = require('./socket');
const { notFound, errorHandler } = require('./middleware/error');

const app = express();
app.set('trust proxy', 1); // behind Railway/Render/Vercel proxy so rate limiting sees real client IPs
fs.mkdirSync(config.uploadDir, { recursive: true });

// Images and videos are loaded by the React app on another port, so allow cross-origin reads.
app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
app.use(cors({ origin: config.clientUrls, credentials: true }));
app.use(express.json({ limit: '1mb' }));

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: 'Too many attempts. Please wait a few minutes and try again.' },
});

app.get('/api/health', (req, res) =>
  res.json({
    status: 'ok',
    time: new Date(),
    db: mongoose.connection.readyState === 1 ? 'connected' : config.mongoUri ? 'disconnected' : 'not_configured',
    email: config.email.enabled,
    gemini: Boolean(config.gemini.apiKey),
  })
);

// On Vercel (serverless), ensure MongoDB is connected lazily before handling API routes.
app.use('/api', async (req, res, next) => {
  try {
    await connectDB();
    next();
  } catch (err) {
    next(err);
  }
});

app.use('/api/auth', authLimiter, require('./routes/authRoutes'));
app.use('/api/incidents', require('./routes/incidentRoutes'));
app.use('/api/sos', require('./routes/sosRoutes'));
app.use('/api/teams', require('./routes/teamRoutes'));
app.use('/api/notifications', require('./routes/notificationRoutes'));
app.use('/api/surveillance', require('./routes/surveillanceRoutes'));
app.use('/api/chat', require('./routes/chatRoutes'));
app.use('/api/admin', require('./routes/adminRoutes'));

app.use(notFound);
app.use(errorHandler);

const server = http.createServer(app);
initSocket(server);

async function start() {
  await connectDB();
  server.listen(config.port, () => {
    console.log(`SafeYatra API running on http://localhost:${config.port}`);
    console.log(`Email notifications: ${config.email.enabled ? `on (${config.email.provider})` : 'off (set RESEND_API_KEY or EMAIL_PASS)'}`);
    console.log(`Gemini assistant:    ${config.gemini.apiKey ? 'on' : 'off, using built-in answers (add GEMINI_API_KEY to .env)'}`);
  });
}

if (require.main === module && !config.isVercel) {
  start();
}

module.exports = server;
