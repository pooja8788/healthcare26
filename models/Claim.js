const mongoose = require('mongoose');

const STATUSES = ['pending', 'approved', 'rejected'];

const claimSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    description: {
      type: String,
      required: true,
      trim: true,
      maxlength: 5000,
    },
    status: {
      type: String,
      enum: STATUSES,
      default: 'pending',
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Claim', claimSchema);
module.exports.STATUSES = STATUSES;
