const mongoose = require('mongoose');
const User = require('../users/user.model');

const doctorSchema = new mongoose.Schema({
  specialization: {
    type: String,
    required: [true, 'Specialization is required'],
    trim: true,
  },
  licenseNumber: {
    type: String,
    required: [true, 'Medical license number is required'],
    unique: true,
  },
  department: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Department',
    required: true,
  },
  qualifications: [
    {
      degree: { type: String, required: true },
      institution: String,
      year: Number,
    },
  ],
  yearsOfExperience: {
    type: Number,
    min: 0,
    default: 0,
  },
  consultationFee: {
    type: Number,
    required: true,
    min: 0,
  },
  bio: {
    type: String,
    maxlength: 1000,
  },
  languages: [{ type: String }],

  // Weekly recurring availability
  workingHours: [
    {
      day: {
        type: String,
        enum: ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'],
        required: true,
      },
      startTime: { type: String, required: true }, // "09:00"
      endTime: { type: String, required: true },   // "17:00"
      slotDurationMinutes: { type: Number, default: 30 },
    },
  ],

  // One-off unavailability (leave, conference, etc.)
  blockedDates: [
    {
      date: { type: Date, required: true },
      reason: String,
    },
  ],

  isVerified: {
    type: Boolean,
    default: false, // admin must verify license before doctor goes live
  },
  verificationDocuments: [
    {
      url: String,
      publicId: String,
      uploadedAt: { type: Date, default: Date.now },
    },
  ],
  averageRating: {
    type: Number,
    default: 0,
    min: 0,
    max: 5,
  },
  totalReviews: {
    type: Number,
    default: 0,
  },
});

doctorSchema.index({ specialization: 1, department: 1 });
doctorSchema.index({ isVerified: 1 });

module.exports = User.discriminator('doctor', doctorSchema);
