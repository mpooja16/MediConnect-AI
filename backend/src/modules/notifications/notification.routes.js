const express = require('express');
const notificationController = require('./notification.controller');
const { protect } = require('../../middlewares/auth.middleware');

const router = express.Router();
router.use(protect);

router.get('/', notificationController.getMyNotifications);
router.patch('/:id/read', notificationController.markAsRead);
router.patch('/read-all', notificationController.markAllAsRead);
router.get('/chat/:appointmentId', notificationController.getChatHistory);

module.exports = router;