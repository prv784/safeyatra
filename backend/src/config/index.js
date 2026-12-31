const os = require('os');
const path = require('path');

const isVercel = Boolean(process.env.VERCEL);
if (!isVercel) {
  require('dotenv').config({ path: path.join(__dirname, '..', '..', '.env'), override: true });
}

// A value still containing the placeholder from .env.example counts as "not set".
const isReal = (value) => Boolean(value) && !String(value).startsWith('YOUR_');

const config = {
  isVercel,
  port: Number(process.env.PORT) || 5000,
  // Falls back to a local MongoDB for local development; on Vercel MONGODB_URI must be set explicitly.
  mongoUri: isReal(process.env.MONGODB_URI) ? process.env.MONGODB_URI : (isVercel ? '' : 'mongodb://127.0.0.1:27017/safeyatra'),
  jwtSecret: process.env.JWT_SECRET,
  clientUrls: (process.env.CLIENT_URL || 'http://localhost:5173').split(',').map((s) => s.trim().replace(/\/+$/, '')).filter(Boolean),
  aiServiceUrl: process.env.AI_SERVICE_URL || 'http://127.0.0.1:8000',
  gemini: {
    apiKey: isReal(process.env.GEMINI_API_KEY) ? process.env.GEMINI_API_KEY : '',
    model: 'gemini-3.1-flash-lite',
  },
  email: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS,
    resendApiKey: isReal(process.env.RESEND_API_KEY) ? process.env.RESEND_API_KEY : '',
    resendFrom: isReal(process.env.RESEND_FROM) ? process.env.RESEND_FROM : 'SafeYatra <onboarding@resend.dev>',
    get provider() {
      if (this.resendApiKey) return 'resend';
      if (isReal(this.user) && isReal(this.pass)) return 'smtp';
      return null;
    },
    get enabled() {
      return Boolean(this.provider);
    },
  },
  uploadDir: isVercel ? path.join(os.tmpdir(), 'safeyatra-uploads') : path.join(__dirname, '..', '..', 'uploads'),
};

if (!isReal(config.jwtSecret) || config.jwtSecret.length < 16) {
  console.error('\nJWT_SECRET is missing or still the placeholder value in backend/.env.');
  console.error('Generate one with:');
  console.error('  node -e "console.log(require(\'crypto\').randomBytes(48).toString(\'hex\'))"\n');
  if (!isVercel) process.exit(1);
}

module.exports = config;
