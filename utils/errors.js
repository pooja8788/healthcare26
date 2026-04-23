/**
 * 👉 SECURITY FIX: Centralized error mapping prevents leaking stack traces
 * and internal messages to clients in production.
 */
function toClientError(err, isProduction) {
  if (err.name === 'ValidationError') {
    return { status: 400, message: 'Invalid request data' };
  }
  if (err.code === 11000) {
    return { status: 409, message: 'Resource already exists' };
  }
  if (err.name === 'JsonWebTokenError' || err.name === 'TokenExpiredError') {
    return { status: 401, message: 'Authentication required' };
  }
  if (err.status && err.message) {
    return { status: err.status, message: err.message };
  }
  if (isProduction) {
    return { status: 500, message: 'Something went wrong' };
  }
  return { status: 500, message: err.message || 'Something went wrong' };
}

module.exports = { toClientError };
