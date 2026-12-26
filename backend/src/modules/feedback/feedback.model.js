const mongoose = require('mongoose');
const Doctor = require('../doctors/doctor.model');

const feedbackSchema = new mongoose.Schema(
  {
    patient: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    doctor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    appointment: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Appointment',
      required: true,
      unique: true, // one feedback per appointment
    },
    rating: {
      type: Number,
      required: true,
      min: 1,
      max: 5,
    },
    comment: {
      type: String,
      maxlength: 1000,
    },
    isAnonymous: {
      type: Boolean,
      default: false,
    },
  },
  { timestamps: true }
);

// ── Recalculate doctor's average rating whenever feedback changes ──
async function recalculateDoctorRating(doctorId) {
  const stats = await mongoose.model('Feedback').aggregate([
    { $match: { doctor: doctorId } },
    {
      $group: {
        _id: '$doctor',
        avgRating: { $avg: '$rating' },
        count: { $sum: 1 },
      },
    },
  ]);

  await Doctor.findByIdAndUpdate(doctorId, {
    averageRating: stats.length ? Math.round(stats[0].avgRating * 10) / 10 : 0,
    totalReviews: stats.length ? stats[0].count : 0,
  });
}

feedbackSchema.post('save', function (doc) {
  recalculateDoctorRating(doc.doctor);
});

feedbackSchema.post('findOneAndDelete', function (doc) {
  if (doc) recalculateDoctorRating(doc.doctor);
});

module.exports = mongoose.model('Feedback', feedbackSchema);
