const express = require('express');
const aiController = require('./ai.controller');
const { protect } = require('../../middlewares/auth.middleware');
const { authorize } = require('../../middlewares/rbac.middleware');
const rateLimiter = require('../../middlewares/rateLimiter.middleware');

const router = express.Router();

// AI endpoints get their own rate limit — these calls cost real money per request
const aiRateLimiter = rateLimiter({ windowMs: 60 * 1000, max: 15 });

router.use(protect, aiRateLimiter);

router.post('/health-assistant/chat', authorize('patient'), aiController.chatWithAssistant);
router.get('/appointments/recommend-slot', authorize('patient'), aiController.getSlotRecommendation);
router.post('/faq', aiController.askFAQ); // any authenticated role

module.exports = router;