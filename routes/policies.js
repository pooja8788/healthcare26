const express = require('express');
const mongoose = require('mongoose');
const Policy = require('../models/Policy');
const { requireAuth, requireRole, attachUserIfPresent } = require('../middleware/auth');
const { createPolicyRules, idParamRule, updatePolicyRules } = require('../validators/policyValidators');
const { handleValidation } = require('../utils/validate');

const router = express.Router();

router.use(requireAuth, attachUserIfPresent);

// 👉 SECURITY FIX: Static paths registered before `/:id` patterns to avoid accidental captures
router.get('/admin/summary', requireRole('admin'), async (_req, res, next) => {
  try {
    const count = await Policy.countDocuments();
    return res.json({ totalPolicies: count });
  } catch (err) {
    return next(err);
  }
});

router.get('/', async (req, res, next) => {
  try {
    if (req.user.role === 'admin') {
      // 👉 SECURITY FIX: Mongoose query builder only — no raw user-controlled operators
      const policies = await Policy.find().populate('userId', 'name email').sort({ createdAt: -1 });
      return res.json({ policies });
    }
    const policies = await Policy.find({ userId: req.user.id }).sort({ createdAt: -1 });
    return res.json({ policies });
  } catch (err) {
    return next(err);
  }
});

router.post('/', createPolicyRules, handleValidation, async (req, res, next) => {
  try {
    if (req.user.role !== 'user') {
      return res.status(403).json({ error: 'Only regular users may create personal policies here' });
    }
    const { policyName, amount } = req.body;
    const policy = await Policy.create({
      userId: new mongoose.Types.ObjectId(req.user.id),
      policyName,
      amount,
    });
    return res.status(201).json({ policy });
  } catch (err) {
    return next(err);
  }
});

router.put('/:id', updatePolicyRules, handleValidation, async (req, res, next) => {
  try {
    const { id } = req.params;
    const filter =
      req.user.role === 'admin'
        ? { _id: id }
        : { _id: id, userId: new mongoose.Types.ObjectId(req.user.id) };

    const updates = {};
    if (req.body.policyName !== undefined) updates.policyName = req.body.policyName;
    if (req.body.amount !== undefined) updates.amount = req.body.amount;
    if (Object.keys(updates).length === 0) {
      return res.status(400).json({ error: 'No updates provided' });
    }

    const policy = await Policy.findOneAndUpdate(filter, updates, {
      new: true,
      runValidators: true,
    });
    if (!policy) {
      return res.status(404).json({ error: 'Not found' });
    }
    return res.json({ policy });
  } catch (err) {
    return next(err);
  }
});

router.delete('/:id', idParamRule, handleValidation, async (req, res, next) => {
  try {
    const { id } = req.params;
    const filter =
      req.user.role === 'admin'
        ? { _id: id }
        : { _id: id, userId: new mongoose.Types.ObjectId(req.user.id) };

    const result = await Policy.deleteOne(filter);
    if (result.deletedCount === 0) {
      return res.status(404).json({ error: 'Not found' });
    }
    return res.json({ ok: true });
  } catch (err) {
    return next(err);
  }
});

module.exports = router;
