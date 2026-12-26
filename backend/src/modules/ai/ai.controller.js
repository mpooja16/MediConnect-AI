const catchAsync = require('../../utils/catchAsync');
const { sendSuccess } = require('../../utils/apiResponse');
const aiService = require('./ai.service');
const appointmentService = require('../appointments/appointment.service');
const patientRepository = require('../patients/patient.repository');
const doctorRepository = require('../doctors/doctor.repository');

exports.chatWithAssistant = catchAsync(async (req, res) => {
  const { message, conversationHistory } = req.body;
  const patient = await patientRepository.findById(req.user.id);

  const result = await aiService.chatWithHealthAssistant(message, conversationHistory, {
    name: patient?.name,
    hasUpcomingAppointment: false, // could be enriched via appointmentRepository lookup
  });

  sendSuccess(res, { data: result });
});

exports.getSlotRecommendation = catchAsync(async (req, res) => {
  const { doctorId, date, reasonForVisit } = req.query;

  const [availableSlots, doctor] = await Promise.all([
    appointmentService.getAvailableSlots(doctorId, date),
    doctorRepository.findById(doctorId),
  ]);

  const recommendation = await aiService.recommendAppointmentSlot({
    patientHistory: '', // could be enriched with a sanitized EMR summary — omitted here for brevity/privacy-by-default
    availableSlots,
    doctorSpecialization: doctor.specialization,
    urgencyIndicators: reasonForVisit,
  });

  sendSuccess(res, { data: recommendation });
});

exports.askFAQ = catchAsync(async (req, res) => {
  const result = await aiService.answerFAQ(req.body.question);
  sendSuccess(res, { data: result });
});