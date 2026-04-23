const mongoose = require('mongoose');

const policySchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    policyName: {
      type: String,
      required: true,
      trim: true,
      maxlength: 200,
    },
    amount: {
      type: Number,
      required: true,
      min: 0,
      max: 1e12,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Policy', policySchema);
