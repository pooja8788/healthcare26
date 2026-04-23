const jwt = require('jsonwebtoken');
const User = require('../models/User');

/**
 * 👉 SECURITY FIX: JWT verified with secret from environment; supports httpOnly cookie
 * (reduces XSS token theft vs localStorage).
 */
function getTokenFromRequest(req) {
  const auth = req.headers.authorization;
  if (auth && auth.startsWith('Bearer ')) {
    return auth.slice(7);
  }
  if (req.cookies && req.cookies.token) {
    return req.cookies.token;
  }
  return null;
}

function requireAuth(req, res, next) {
  try {
    const token = getTokenFromRequest(req);
    if (!token) {
      return res.status(401).json({ error: 'Authentication required' });
    }
    const secret = process.env.JWT_SECRET;
    if (!secret) {
      throw new Error('JWT_SECRET is not configured');
    }
    const payload = jwt.verify(token, secret);
    req.user = { id: payload.sub, role: payload.role };
    return next();
  } catch {
    return res.status(401).json({ error: 'Authentication required' });
  }
}

function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return res.status(403).json({ error: 'Forbidden' });
    }
    return next();
  };
}

/**
 * 👉 SECURITY FIX: Loads user from DB using Mongoose (typed ObjectId) — no raw string injection.
 */
async function attachUserIfPresent(req, res, next) {
  try {
    if (!req.user || !req.user.id) return next();
    const user = await User.findById(req.user.id).select('name email role');
    if (!user) {
      return res.status(401).json({ error: 'Authentication required' });
    }
    req.dbUser = user;
    return next();
  } catch {
    return res.status(401).json({ error: 'Authentication required' });
  }
}

module.exports = { requireAuth, requireRole, attachUserIfPresent, getTokenFromRequest };
