const AppError = require('../../utils/AppError');
const Feedback = require('./feedback.model');
const appointmentRepository = require('../appointments/appointment.repository');

// Lightweight profanity check — production would use a proper moderation
// service/API (e.g., Perspective API) rather than a static word list.
const FLAGGED_TERMS = ['idiot', 'stupid', 'hate']; // illustrative placeholder list

class FeedbackService {
  async submit(patientId, { appointmentId, rating, comment, isAnonymous }) {
    const appointment = await appointmentRepository.findById(appointmentId);
    if (!appointment) throw new AppError('Appointment not found', 404, 'APPOINTMENT_NOT_FOUND');

    if (String(appointment.patient._id) !== String(patientId)) {
      throw new AppError('You can only leave feedback for your own appointments', 403, 'FORBIDDEN');
    }

    if (appointment.status !== 'completed') {
      throw new AppError(
        'Feedback can only be submitted for completed appointments',
        400,
        'APPOINTMENT_NOT_COMPLETED'
      );
    }

    const existing = await Feedback.findOne({ appointment: appointmentId });
    if (existing) {
      throw new AppError('Feedback already submitted for this appointment', 409, 'FEEDBACK_EXISTS');
    }

    const needsModeration = this._containsFlaggedContent(comment);

    const feedback = await Feedback.create({
      patient: patientId,
      doctor: appointment.doctor._id,
      appointment: appointmentId,
      rating,
      comment,
      isAnonymous: !!isAnonymous,
      isFlaggedForReview: needsModeration,
    });

    return feedback;
  }

  async getForDoctor(doctorId, { page = 1, limit = 20 }) {
    const skip = (page - 1) * limit;
    const [feedback, total] = await Promise.all([
      Feedback.find({ doctor: doctorId, isFlaggedForReview: false })
        .populate('patient', 'name avatar')
        .sort('-createdAt')
        .skip(skip)
        .limit(limit)
        .then((results) =>
          results.map((f) => ({
            ...f.toObject(),
            patient: f.isAnonymous ? { name: 'Anonymous Patient' } : f.patient,
          }))
        ),
      Feedback.countDocuments({ doctor: doctorId, isFlaggedForReview: false }),
    ]);

    return { feedback, meta: { page: Number(page), limit: Number(limit), total, totalPages: Math.ceil(total / limit) } };
  }

  _containsFlaggedContent(comment) {
    if (!comment) return false;
    const lower = comment.toLowerCase();
    return FLAGGED_TERMS.some((term) => lower.includes(term));
  }

  // ── Admin moderation ──
  async listFlagged() {
    return Feedback.find({ isFlaggedForReview: true })
      .populate('patient', 'name email')
      .populate('doctor', 'name');
  }

  async approveFlagged(feedbackId) {
    return Feedback.findByIdAndUpdate(feedbackId, { isFlaggedForReview: false }, { new: true });
  }

  async removeFeedback(feedbackId) {
    const feedback = await Feedback.findByIdAndDelete(feedbackId);
    return feedback;
  }
}

module.exports = new FeedbackService();