const catchAsync = require('../../utils/catchAsync');
const { sendSuccess } = require('../../utils/apiResponse');
const notificationService = require('./notification.service');
const chatMessageService = require('./chatMessage.service');

exports.getMyNotifications = catchAsync(async (req, res) => {
  const result = await notificationService.getForUser(req.user.id, req.query);
  sendSuccess(res, {
    data: { notifications: result.notifications },
    meta: result.meta,
  });
});

exports.markAsRead = catchAsync(async (req, res) => {
  const notification = await notificationService.markAsRead(req.user.id, req.params.id);
  sendSuccess(res, { message: 'Notification marked as read', data: { notification } });
});

exports.markAllAsRead = catchAsync(async (req, res) => {
  await notificationService.markAllAsRead(req.user.id);
  sendSuccess(res, { message: 'All notifications marked as read' });
});

exports.getChatHistory = catchAsync(async (req, res) => {
  const result = await chatMessageService.getHistory(req.params.appointmentId, req.query);
  sendSuccess(res, { data: { messages: result.messages }, meta: result.meta });
});