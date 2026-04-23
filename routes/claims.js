const express = require('express');
const mongoose = require('mongoose');
const Claim = require('../models/Claim');
const { requireAuth, requireRole, attachUserIfPresent } = require('../middleware/auth');
const { createClaimRules, updateStatusRules } = require('../validators/claimValidators');
const { handleValidation } = require('../utils/validate');

const router = express.Router();

router.use(requireAuth, attachUserIfPresent);

router.get('/', async (req, res, next) => {
  try {
    if (req.user.role === 'admin') {
      // 👉 SECURITY FIX: Mongoose query API only (no string-built raw queries)
      const claims = await Claim.find().populate('userId', 'name email').sort({ createdAt: -1 });
      return res.json({ claims });
    }
    const claims = await Claim.find({ userId: req.user.id }).sort({ createdAt: -1 });
    return res.json({ claims });
  } catch (err) {
    return next(err);
  }
});

router.post('/', createClaimRules, handleValidation, async (req, res, next) => {
  try {
    if (req.user.role !== 'user') {
      return res.status(403).json({ error: 'Only users may submit claims' });
    }
    const { description } = req.body;
    const claim = await Claim.create({
      userId: new mongoose.Types.ObjectId(req.user.id),
      description,
      status: 'pending',
    });
    return res.status(201).json({ claim });
  } catch (err) {
    return next(err);
  }
});

router.patch('/:id/status', requireRole('admin'), updateStatusRules, handleValidation, async (req, res, next) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    const claim = await Claim.findByIdAndUpdate(
      id,
      { status },
      { new: true, runValidators: true }
    );
    if (!claim) {
      return res.status(404).json({ error: 'Not found' });
    }
    return res.json({ claim });
  } catch (err) {
    return next(err);
  }
});

router.delete('/:id', requireRole('admin'), async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ error: 'Invalid id' });
    }
    const result = await Claim.deleteOne({ _id: id });
    if (result.deletedCount === 0) {
      return res.status(404).json({ error: 'Not found' });
    }
    return res.json({ ok: true });
  } catch (err) {
    return next(err);
  }
});

module.exports = router;
