const mongoose = require('mongoose');

const prescriptionSchema = new mongoose.Schema(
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
    emr: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'EMR',
      default: null,
    },
    medications: [
      {
        name: { type: String, required: true },
        dosage: { type: String, required: true },     // "500mg"
        frequency: { type: String, required: true },   // "Twice daily"
        duration: { type: String, required: true },    // "7 days"
        instructions: String,                            // "Take after food"
      },
    ],
    issuedDate: {
      type: Date,
      default: Date.now,
    },
    validUntil: Date,
    status: {
      type: String,
      enum: ['active', 'completed', 'cancelled'],
      default: 'active',
    },
    digitalSignature: {
      // simple integrity mechanism: hash proving doctor issued this exact content
      doctorId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
      signedAt: Date,
      hash: String,
    },
    pdfUrl: String, // generated PDF stored on Cloudinary
  },
  { timestamps: true }
);

prescriptionSchema.index({ patient: 1, issuedDate: -1 });

module.exports = mongoose.model('Prescription', prescriptionSchema);
