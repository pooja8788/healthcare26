const { toClientError } = require('../utils/errors');

// 👉 SECURITY FIX: Global error handler — no sensitive details in production responses
function errorHandler(err, req, res, next) {
  const isProduction = process.env.NODE_ENV === 'production';
  const { status, message } = toClientError(err, isProduction);

  if (!isProduction && status >= 500) {
    // eslint-disable-next-line no-console
    console.error(err);
  } else if (isProduction && status >= 500) {
    // eslint-disable-next-line no-console
    console.error('Server error', { name: err.name });
  }

  res.status(status).json({ error: message });
}

module.exports = { errorHandler };
