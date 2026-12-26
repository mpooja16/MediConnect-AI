const Notification = require('./notification.model');
const { getIO } = require('../../config/socket');
const emailService = require('./email.service');
const User = require('../users/user.model');
const logger = require('../../config/logger');

class NotificationService {
  /**
   * Central entry point for firing a notification through however many
   * channels are appropriate. Always persists to DB (source of truth),
   * then best-effort pushes through live/email channels.
   */
  async notify(recipientId, { type, title, message, relatedEntity, deliveryChannels = ['in_app'] }) {
    const notification = await Notification.create({
      recipient: recipientId,
      type,
      title,
      message,
      relatedEntity,
      deliveryChannels,
    });

    // Real-time push via Socket.IO — reaches the user instantly if online.
    try {
      getIO().to(`user:${recipientId}`).emit('notification:new', notification);
    } catch (err) {
      // Socket.IO not initialized (e.g., during tests) or transient error —
      // notification is still safely persisted, so this is non-fatal.
      logger.warn(`Failed to push real-time notification: ${err.message}`);
    }

    if (deliveryChannels.includes('email')) {
      this._sendEmailNotification(recipientId, title, message).catch((err) =>
        logger.error(`Failed to send email notification: ${err.message}`)
      );
    }

    return notification;
  }

  async getForUser(userId, { isRead, page = 1, limit = 20 }) {
    const query = { recipient: userId };
    if (isRead !== undefined) query.isRead = isRead === 'true';

    const skip = (page - 1) * limit;
    const [notifications, total, unreadCount] = await Promise.all([
      Notification.find(query).sort('-createdAt').skip(skip).limit(limit),
      Notification.countDocuments(query),
      Notification.countDocuments({ recipient: userId, isRead: false }),
    ]);

    return {
      notifications,
      meta: { page: Number(page), limit: Number(limit), total, totalPages: Math.ceil(total / limit), unreadCount },
    };
  }

  async markAsRead(userId, notificationId) {
    return Notification.findOneAndUpdate(
      { _id: notificationId, recipient: userId }, // ensures a user can't mark someone else's notification read
      { isRead: true },
      { new: true }
    );
  }

  async markAllAsRead(userId) {
    return Notification.updateMany({ recipient: userId, isRead: false }, { isRead: true });
  }

  async _sendEmailNotification(recipientId, title, message) {
    const user = await User.findById(recipientId);
    if (!user) return;
    await emailService.sendGenericNotificationEmail(user, title, message);
  }
}

module.exports = new NotificationService();