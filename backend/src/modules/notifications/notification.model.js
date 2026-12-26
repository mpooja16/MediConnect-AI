const mongoose = require('mongoose');

const notificationSchema = new mongoose.Schema(
  {
    recipient: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    type: {
      type: String,
      enum: [
        'appointment_booked',
        'appointment_confirmed',
        'appointment_cancelled',
        'appointment_reminder',
        'medicine_reminder',
        'new_prescription',
        'lab_report_ready',
        'new_message',
        'system',
      ],
      required: true,
    },
    title: { type: String, required: true },
    message: { type: String, required: true },
    relatedEntity: {
      entityType: { type: String, enum: ['Appointment', 'Prescription', 'EMR', null] },
      entityId: { type: mongoose.Schema.Types.ObjectId },
    },
    isRead: {
      type: Boolean,
      default: false,
      index: true,
    },
    deliveryChannels: [{ type: String, enum: ['in_app', 'email', 'sms', 'push'] }],
  },
  { timestamps: true }
);

notificationSchema.index({ recipient: 1, isRead: 1, createdAt: -1 });

// TTL: auto-delete read notifications after 90 days to keep the collection lean
notificationSchema.index(
  { createdAt: 1 },
  { expireAfterSeconds: 90 * 24 * 60 * 60, partialFilterExpression: { isRead: true } }
);

module.exports = mongoose.model('Notification', notificationSchema);
