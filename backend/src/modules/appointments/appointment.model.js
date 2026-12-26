const mongoose = require('mongoose');

const appointmentSchema = new mongoose.Schema(
  {
    patient: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    doctor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    department: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Department',
      required: true,
    },
    appointmentDate: {
      type: Date,
      required: [true, 'Appointment date is required'],
      index: true,
    },
    startTime: {
      type: String, // "14:30"
      required: true,
    },
    endTime: {
      type: String,
      required: true,
    },
    reasonForVisit: {
      type: String,
      required: true,
      maxlength: 500,
    },
    status: {
      type: String,
      enum: [
        'pending',      // booked, awaiting doctor confirmation
        'confirmed',
        'in_progress',
        'completed',
        'cancelled',
        'no_show',
      ],
      default: 'pending',
      index: true,
    },
    type: {
      type: String,
      enum: ['in_person', 'video_call', 'phone_call'],
      default: 'in_person',
    },
    cancellationReason: String,
    cancelledBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
    remindersSent: [
      {
        sentAt: Date,
        channel: { type: String, enum: ['email', 'sms', 'push'] },
      },
    ],
    // AI-generated recommendation metadata (why this slot/doctor was suggested)
    aiRecommendation: {
      wasAiSuggested: { type: Boolean, default: false },
      confidenceScore: Number,
      reasoning: String,
    },
  },
  { timestamps: true }
);

// ── Compound index: critical for conflict-detection queries ──
appointmentSchema.index({ doctor: 1, appointmentDate: 1, startTime: 1 });
appointmentSchema.index({ patient: 1, appointmentDate: -1 });

// ── Prevent double-booking the same doctor/date/time ──────
appointmentSchema.index(
  { doctor: 1, appointmentDate: 1, startTime: 1 },
  {
    unique: true,
    partialFilterExpression: { status: { $in: ['pending', 'confirmed', 'in_progress'] } },
  }
);

module.exports = mongoose.model('Appointment', appointmentSchema);
