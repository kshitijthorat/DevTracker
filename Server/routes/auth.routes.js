const express = require('express');
const { rateLimit } = require('express-rate-limit');

const { protect } = require('../middleware/auth.middleware');
const { validateRequest } = require('../middleware/validate.middleware');
const authController = require('../controllers/auth.controller');
const { registerValidator, loginValidator } = require('../validators/auth.validator');

const router = express.Router();
const rateLimitOptions = {
  windowMs: 15 * 60 * 1000,
  max: 20
};
const registerLimiter = rateLimit(rateLimitOptions);
const loginLimiter = rateLimit(rateLimitOptions);

router.post(
  '/register',
  registerLimiter,
  ...registerValidator,
  validateRequest,
  authController.register
);
router.post(
  '/login',
  loginLimiter,
  ...loginValidator,
  validateRequest,
  authController.login
);
router.post('/logout', authController.logout);
router.get('/me', protect, authController.getMe);

module.exports = router;
