const ChatMessage = require('./chatMessage.model');

class ChatMessageService {
  async create(data) {
    const message = await ChatMessage.create(data);
    return ChatMessage.findById(message._id).populate('sender', 'name avatar role');
  }

  async getHistory(appointmentId, { page = 1, limit = 50 }) {
    const skip = (page - 1) * limit;
    const [messages, total] = await Promise.all([
      ChatMessage.find({ appointment: appointmentId })
        .populate('sender', 'name avatar role')
        .sort('-createdAt')
        .skip(skip)
        .limit(limit),
      ChatMessage.countDocuments({ appointment: appointmentId }),
    ]);
    return { messages: messages.reverse(), meta: { page, limit, total } };
  }

  async markAsRead(appointmentId, userId) {
    return ChatMessage.updateMany(
      { appointment: appointmentId, readBy: { $ne: userId } },
      { $addToSet: { readBy: userId } }
    );
  }
}

module.exports = new ChatMessageService();