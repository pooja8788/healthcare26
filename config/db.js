const mongoose = require('mongoose');

/**
 * 👉 SECURITY FIX: Connection string from environment only (no hardcoded credentials).
 */
async function connectDatabase() {
  const uri = process.env.MONGODB_URI;
  if (!uri) {
    throw new Error('MONGODB_URI is not set');
  }

  mongoose.set('strictQuery', true);

  await mongoose.connect(uri, {
    // 👉 SECURITY FIX: Sensible defaults; avoid deprecated options
    autoIndex: process.env.NODE_ENV !== 'production',
  });
}

module.exports = { connectDatabase };
