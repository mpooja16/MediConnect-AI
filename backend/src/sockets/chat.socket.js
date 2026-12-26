const Appointment = require('../modules/appointments/appointment.model');
const chatMessageService = require('../modules/notifications/chatMessage.service');
const logger = require('../config/logger');

module.exports = (io, socket) => {
  /**
   * A "conversation" is scoped to a specific appointment/doctor-patient pair,
   * not an open platform-wide chat — enforces the same "circle of care"
   * boundary used for EMR access (Part 7).
   */
  socket.on('chat:join', async ({ appointmentId }, callback) => {
    try {
      const appointment = await Appointment.findById(appointmentId);
      if (!appointment) {
        return callback?.({ success: false, message: 'Appointment not found' });
      }

      const isParticipant =
        String(appointment.patient) === String(socket.userId) ||
        String(appointment.doctor) === String(socket.userId);

      if (!isParticipant) {
        return callback?.({ success: false, message: 'You are not a participant in this conversation' });
      }

      socket.join(`chat:${appointmentId}`);
      callback?.({ success: true });
    } catch (err) {
      logger.error(`chat:join error: ${err.message}`);
      callback?.({ success: false, message: 'Failed to join conversation' });
    }
  });

  socket.on('chat:message', async ({ appointmentId, content }, callback) => {
    try {
      if (!content || content.trim().length === 0) {
        return callback?.({ success: false, message: 'Message cannot be empty' });
      }
      if (content.length > 2000) {
        return callback?.({ success: false, message: 'Message too long' });
      }

      const appointment = await Appointment.findById(appointmentId);
      if (!appointment) {
        return callback?.({ success: false, message: 'Appointment not found' });
      }

      const isParticipant =
        String(appointment.patient) === String(socket.userId) ||
        String(appointment.doctor) === String(socket.userId);
      if (!isParticipant) {
        return callback?.({ success: false, message: 'Forbidden' });
      }

      // Persist first — the DB is the source of truth for chat history
      const message = await chatMessageService.create({
        appointment: appointmentId,
        sender: socket.userId,
        content: content.trim(),
      });

      // Then broadcast to everyone in the room (including sender, for multi-device sync)
      io.to(`chat:${appointmentId}`).emit('chat:message', message);

      callback?.({ success: true, message });
    } catch (err) {
      logger.error(`chat:message error: ${err.message}`);
      callback?.({ success: false, message: 'Failed to send message' });
    }
  });

  socket.on('chat:typing', ({ appointmentId }) => {
    socket.to(`chat:${appointmentId}`).emit('chat:typing', { userId: socket.userId });
  });
};