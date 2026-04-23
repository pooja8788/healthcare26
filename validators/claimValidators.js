const { body, param } = require('express-validator');
const Claim = require('../models/Claim');

// 👉 SECURITY FIX: Claim text/status validated server-side (never trust the browser)
const createClaimRules = [
  body('description')
    .trim()
    .isLength({ min: 5, max: 5000 })
    .withMessage('Description must be 5–5000 characters'),
];

const updateStatusRules = [
  param('id').isMongoId().withMessage('Invalid id'),
  body('status')
    .isIn(Claim.STATUSES)
    .withMessage('Invalid status'),
];

module.exports = { createClaimRules, updateStatusRules };
