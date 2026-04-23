const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { registerRules, loginRules } = require('../validators/authValidators');
const { handleValidation } = require('../utils/validate');
const { requireAuth, attachUserIfPresent } = require('../middleware/auth');

const router = express.Router();

const SALT_ROUNDS = 12;

function signToken(user) {
  const secret = process.env.JWT_SECRET;
  if (!secret) throw new Error('JWT_SECRET is not configured');
  const expiresIn = process.env.JWT_EXPIRES_IN || '8h';
  return jwt.sign(
    { sub: user._id.toString(), role: user.role },
    secret,
    { expiresIn, issuer: 'healthcare-portal' }
  );
}

function cookieOptions() {
  const isProd = process.env.NODE_ENV === 'production';
  return {
    httpOnly: true, // 👉 SECURITY FIX: JS cannot read token — mitigates XSS token theft
    sameSite: 'strict', // 👉 SECURITY FIX: CSRF mitigation for cookie-based auth
    secure: isProd, // 👉 SECURITY FIX: HTTPS-only in production
    maxAge: 8 * 60 * 60 * 1000,
    path: '/',
  };
}

router.post('/register', registerRules, handleValidation, async (req, res, next) => {
  try {
    const { name, email, password } = req.body;

    // 👉 SECURITY FIX: Password hashed with bcrypt (adaptive cost)
    const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);

    const user = await User.create({
      name,
      email,
      passwordHash,
      role: 'user',
    });

    const token = signToken(user);
    res.cookie('token', token, cookieOptions());

    // 👉 SECURITY FIX: Prefer httpOnly cookie over returning JWT in JSON (reduces accidental leakage)
    return res.status(201).json({
      user: { id: user._id, name: user.name, email: user.email, role: user.role },
    });
  } catch (err) {
    return next(err);
  }
});

router.post('/login', loginRules, handleValidation, async (req, res, next) => {
  try {
    const { email, password } = req.body;

    // 👉 SECURITY FIX: Explicit field selection to compare password hash safely
    const user = await User.findOne({ email }).select('+passwordHash');
    if (!user) {
      // 👉 SECURITY FIX: Same message as wrong password to prevent user enumeration
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    const ok = await bcrypt.compare(password, user.passwordHash);
    if (!ok) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    const token = signToken(user);
    res.cookie('token', token, cookieOptions());

    // 👉 SECURITY FIX: Prefer httpOnly cookie over returning JWT in JSON (reduces accidental leakage)
    return res.json({
      user: { id: user._id, name: user.name, email: user.email, role: user.role },
    });
  } catch (err) {
    return next(err);
  }
});

router.post('/logout', (_req, res) => {
  const isProd = process.env.NODE_ENV === 'production';
  // 👉 SECURITY FIX: Clear cookie with matching flags so browsers reliably remove it
  res.clearCookie('token', { path: '/', httpOnly: true, sameSite: 'strict', secure: isProd });
  return res.json({ ok: true });
});

router.get('/me', requireAuth, attachUserIfPresent, (req, res) => {
  const u = req.dbUser;
  return res.json({
    user: { id: u._id, name: u.name, email: u.email, role: u.role },
  });
});

module.exports = router;
