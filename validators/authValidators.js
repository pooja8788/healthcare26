const { body } = require('express-validator');

// 👉 SECURITY FIX: Strong validation rules reduce injection and malformed input surface
const registerRules = [
  body('name')
    .trim()
    .isLength({ min: 2, max: 120 })
    .withMessage('Name must be 2–120 characters')
    .matches(/^[\p{L}\p{N}\s'.-]+$/u)
    .withMessage('Name contains invalid characters'),
  body('email')
    .trim()
    .isEmail()
    .normalizeEmail()
    .isLength({ max: 254 })
    .withMessage('Valid email required'),
  body('password')
    .isLength({ min: 10, max: 128 })
    .withMessage('Password must be 10–128 characters')
    .matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).+$/)
    .withMessage('Password must include upper, lower, and a number'),
];

const loginRules = [
  body('email').trim().isEmail().normalizeEmail(),
  body('password').isLength({ min: 1, max: 128 }),
];

module.exports = { registerRules, loginRules };
