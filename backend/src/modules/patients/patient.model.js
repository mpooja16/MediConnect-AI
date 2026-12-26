const mongoose = require('mongoose');
const User = require('../users/user.model');

const patientSchema = new mongoose.Schema({
  dateOfBirth: {
    type: Date,
    required: [true, 'Date of birth is required'],
    validate: {
      validator: (dob) => dob < new Date(),
      message: 'Date of birth must be in the past',
    },
  },
  gender: {
    type: String,
    enum: ['male', 'female', 'other', 'prefer_not_to_say'],
    required: true,
  },
  bloodGroup: {
    type: String,
    enum: ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-', 'unknown'],
    default: 'unknown',
  },
  address: {
    street: String,
    city: String,
    state: String,
    zipCode: String,
    country: { type: String, default: 'India' },
  },
  emergencyContact: {
    name: { type: String, required: true },
    relationship: { type: String, required: true },
    phone: {
      type: String,
      required: true,
      match: [/^\+?[0-9]{7,15}$/, 'Invalid emergency contact number'],
    },
  },
  allergies: [{ type: String, trim: true }],
  chronicConditions: [{ type: String, trim: true }],
  currentMedications: [
    {
      name: String,
      dosage: String,
      frequency: String,
    },
  ],
  insuranceInfo: {
    provider: String,
    policyNumber: String,
    validUntil: Date,
  },
  medicineReminders: [
    {
      medicineName: { type: String, required: true },
      dosage: String,
      times: [{ type: String }], // e.g. ["08:00", "20:00"]
      startDate: Date,
      endDate: Date,
      isActive: { type: Boolean, default: true },
    },
  ],
  preferredLanguage: {
    type: String,
    default: 'en',
  },
});

// ── Virtual: computed age ────────────────────────────────
patientSchema.virtual('age').get(function () {
  if (!this.dateOfBirth) return null;
  const diff = Date.now() - this.dateOfBirth.getTime();
  return Math.floor(diff / (1000 * 60 * 60 * 24 * 365.25));
});

module.exports = User.discriminator('patient', patientSchema);