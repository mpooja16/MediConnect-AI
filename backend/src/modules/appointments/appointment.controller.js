const catchAsync = require('../../utils/catchAsync');
const { sendSuccess } = require('../../utils/apiResponse');
const appointmentService = require('./appointment.service');

exports.getAvailableSlots = catchAsync(async (req, res) => {
  const { doctorId, date } = req.query;
  const slots = await appointmentService.getAvailableSlots(doctorId, date);
  sendSuccess(res, { data: { slots } });
});

exports.bookAppointment = catchAsync(async (req, res) => {
  const appointment = await appointmentService.bookAppointment(req.user.id, req.body);
  sendSuccess(res, { statusCode: 201, message: 'Appointment booked successfully', data: { appointment } });
});

exports.confirmAppointment = catchAsync(async (req, res) => {
  const appointment = await appointmentService.confirmAppointment(req.user.id, req.params.id);
  sendSuccess(res, { message: 'Appointment confirmed', data: { appointment } });
});

exports.cancelAppointment = catchAsync(async (req, res) => {
  const appointment = await appointmentService.cancelAppointment(
    req.user.id,
    req.user.role,
    req.params.id,
    req.body.reason
  );
  sendSuccess(res, { message: 'Appointment cancelled', data: { appointment } });
});

exports.completeAppointment = catchAsync(async (req, res) => {
  const appointment = await appointmentService.completeAppointment(req.user.id, req.params.id);
  sendSuccess(res, { message: 'Appointment marked as completed', data: { appointment } });
});

exports.markNoShow = catchAsync(async (req, res) => {
  const appointment = await appointmentService.markNoShow(req.user.id, req.params.id);
  sendSuccess(res, { message: 'Appointment marked as no-show', data: { appointment } });
});

exports.getMyAppointmentsAsPatient = catchAsync(async (req, res) => {
  const result = await appointmentService.getPatientAppointments(req.user.id, req.query);
  sendSuccess(res, { data: { appointments: result.appointments }, meta: result.meta });
});

exports.getMyAppointmentsAsDoctor = catchAsync(async (req, res) => {
  const result = await appointmentService.getDoctorAppointments(req.user.id, req.query);
  sendSuccess(res, { data: { appointments: result.appointments }, meta: result.meta });
});
