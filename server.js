require('dotenv').config();

const path = require('path');
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const cookieParser = require('cookie-parser');
const rateLimit = require('express-rate-limit');
const mongoSanitize = require('express-mongo-sanitize');

const { connectDatabase } = require('./config/db');
const { errorHandler } = require('./middleware/errorHandler');

const authRoutes = require('./routes/auth');
const policyRoutes = require('./routes/policies');
const claimRoutes = require('./routes/claims');

const app = express();
const PORT = Number(process.env.PORT) || 4000;

// 👉 SECURITY FIX: Helmet sets secure HTTP headers (CSP, X-Frame-Options, etc.)
app.use(
  helmet({
    contentSecurityPolicy: {
      useDefaults: true,
      directives: {
        "default-src": ["'self'"],
        "script-src": ["'self'"],
        "style-src": ["'self'", "'unsafe-inline'"],
        "img-src": ["'self'", 'data:'],
        "connect-src": ["'self'"],
      },
    },
  })
);

// 👉 SECURITY FIX: Limit request size to reduce abuse / DoS
app.use(express.json({ limit: '100kb' }));
app.use(express.urlencoded({ extended: false, limit: '100kb' }));
app.use(cookieParser());

// 👉 SECURITY FIX: Mitigate NoSQL injection by stripping/replacing risky keys in request data
app.use(mongoSanitize());

// 👉 SECURITY FIX: CORS locked to same origin in dev (adjust ALLOWED_ORIGINS for prod)
const allowedOrigins = (process.env.ALLOWED_ORIGINS || 'http://localhost:4000')
  .split(',')
  .map((s) => s.trim())
  .filter(Boolean);

app.use(
  cors({
    origin(origin, cb) {
      if (!origin) return cb(null, true);
      if (allowedOrigins.includes(origin)) return cb(null, true);
      // 👉 SECURITY FIX: Fail closed for unknown origins (avoid throwing inside CORS callback)
      return cb(null, false);
    },
    credentials: true,
  })
);

// 👉 SECURITY FIX: Rate limiting slows brute-force and automated abuse
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 50,
  standardHeaders: true,
  legacyHeaders: false,
});

const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 300,
  standardHeaders: true,
  legacyHeaders: false,
});

app.use('/api/auth', authLimiter, authRoutes);
app.use('/api/policies', apiLimiter, policyRoutes);
app.use('/api/claims', apiLimiter, claimRoutes);

// 👉 SECURITY FIX: Static hosting only for public assets (no server secrets here)
app.use(express.static(path.join(__dirname, 'public')));

app.get('/', (_req, res) => {
  res.redirect('/login.html');
});

app.get('/health', (_req, res) => res.json({ ok: true }));

app.use((_req, res) => {
  res.status(404).json({ error: 'Not found' });
});

app.use(errorHandler);

async function start() {
  try {
    await connectDatabase();
    app.listen(PORT, () => {
      // eslint-disable-next-line no-console
      console.log(`Secure Healthcare Portal listening on http://localhost:${PORT}`);
    });
  } catch (err) {
    // eslint-disable-next-line no-console
    console.error('Failed to start server', err);
    process.exit(1);
  }
}

start();
