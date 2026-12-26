const mongoose = require('mongoose');

const emrSchema = new mongoose.Schema(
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
    },
    appointment: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Appointment',
      default: null, // may exist independent of a formal appointment (e.g. walk-in)
    },
    visitDate: {
      type: Date,
      default: Date.now,
      index: true,
    },
    chiefComplaint: {
      type: String,
      required: true,
    },
    vitals: {
      bloodPressure: String,   // "120/80"
      heartRate: Number,       // bpm
      temperature: Number,     // Celsius
      respiratoryRate: Number,
      oxygenSaturation: Number,
      weight: Number,          // kg
      height: Number,          // cm
    },
    diagnosis: [
      {
        condition: { type: String, required: true },
        icdCode: String, // ICD-10 code for standardization
        notes: String,
      },
    ],
    clinicalNotes: {
      type: String,
      maxlength: 5000,
    },
    labReports: [
      {
        testName: String,
        fileUrl: String,
        publicId: String, // Cloudinary
        uploadedAt: { type: Date, default: Date.now },
        aiSummary: String, // AI-generated plain-language summary
      },
    ],
    attachments: [
      {
        name: String,
        url: String,
        publicId: String,
        type: { type: String, enum: ['image', 'pdf', 'document'] },
      },
    ],
    followUpRequired: {
      type: Boolean,
      default: false,
    },
    followUpDate: Date,
    isConfidential: {
      type: Boolean,
      default: false, // extra access restriction for sensitive records
    },
  },
  { timestamps: true }
);

emrSchema.index({ patient: 1, visitDate: -1 });

module.exports = mongoose.model('EMR', emrSchema);
