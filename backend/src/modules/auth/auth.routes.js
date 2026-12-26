const express = require('express');
const authController = require('./auth.controller');
const { protect } = require('../../middlewares/auth.middleware');
const validate = require('../../middlewares/validate.middleware');
const rateLimiter = require('../../middlewares/rateLimiter.middleware');
const {
  registerSchema,
  loginSchema,
  forgotPasswordSchema,
  resetPasswordSchema,
  changePasswordSchema,
} = require('./auth.validation');

const router = express.Router();

// Stricter rate limit specifically on auth endpoints (brute-force mitigation)
const authRateLimiter = rateLimiter({ windowMs: 15 * 60 * 1000, max: 20 });
const strictAuthRateLimiter = rateLimiter({ windowMs: 15 * 60 * 1000, max: 5 }); // login/reset

router.post('/register', authRateLimiter, validate(registerSchema), authController.register);
router.post('/login', strictAuthRateLimiter, validate(loginSchema), authController.login);
router.post('/refresh-token', authController.refreshToken);
router.post('/logout', protect, authController.logout);
router.post('/logout-all', protect, authController.logoutAllDevices);
router.post(
  '/forgot-password',
  strictAuthRateLimiter,
  validate(forgotPasswordSchema),
  authController.forgotPassword
);
router.post('/reset-password', validate(resetPasswordSchema), authController.resetPassword);
router.patch(
  '/change-password',
  protect,
  validate(changePasswordSchema),
  authController.changePassword
);
router.get('/me', protect, authController.getMe);

module.exports = router;
