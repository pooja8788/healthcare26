const { validationResult } = require('express-validator');

// 👉 SECURITY FIX: Reject requests with validation errors before touching DB
function handleValidation(req, res, next) {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ error: 'Invalid input', details: errors.array() });
  }
  return next();
}

module.exports = { handleValidation };
