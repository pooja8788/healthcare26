const { body, param } = require('express-validator');

// 👉 SECURITY FIX: Validate and constrain all policy inputs before DB writes
const createPolicyRules = [
  body('policyName')
    .trim()
    .isLength({ min: 2, max: 200 })
    .withMessage('Policy name required'),
  body('amount')
    .isFloat({ min: 0, max: 1e12 })
    .withMessage('Amount must be a non-negative number'),
];

const idParamRule = [
  param('id').isMongoId().withMessage('Invalid id'),
];

const updatePolicyRules = [
  ...idParamRule,
  body('policyName').optional().trim().isLength({ min: 2, max: 200 }),
  body('amount').optional().isFloat({ min: 0, max: 1e12 }),
];

module.exports = { createPolicyRules, idParamRule, updatePolicyRules };
