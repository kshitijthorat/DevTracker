const { rateLimit } = require('express-rate-limit');

const mutationMethods = new Set(['POST', 'PATCH', 'DELETE']);
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 120,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Too many write requests from this IP. Please try again later.'
  }
});

function writeLimiter(req, res, next) {
  if (!mutationMethods.has(req.method)) {
    return next();
  }
  return limiter(req, res, next);
}

module.exports = { writeLimiter };
