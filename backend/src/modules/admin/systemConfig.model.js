const mongoose = require('mongoose');

// Single-document collection — there is only ever ONE config document.
const systemConfigSchema = new mongoose.Schema(
  {
    maxActiveAppointmentsPerDoctorPatientPair: { type: Number, default: 1, min: 1 },
    cancellationWindowHours: { type: Number, default: 4, min: 0 },
    appointmentReminderHoursBefore: { type: Number, default: 24, min: 1 },
    maxLoginAttempts: { type: Number, default: 5, min: 3 },
    accountLockDurationMinutes: { type: Number, default: 30, min: 5 },
    maintenanceMode: { type: Boolean, default: false },
    updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true }
);

module.exports = mongoose.model('SystemConfig', systemConfigSchema);