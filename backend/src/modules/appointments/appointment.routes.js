const express = require('express');
const appointmentController = require('./appointment.controller');
const { protect } = require('../../middlewares/auth.middleware');
const { authorize } = require('../../middlewares/rbac.middleware');
const validate = require('../../middlewares/validate.middleware');
const { bookAppointmentSchema, cancelAppointmentSchema } = require('./appointment.validation');

const router = express.Router();

router.use(protect);

router.get('/available-slots', appointmentController.getAvailableSlots);

router.post(
  '/',
  authorize('patient'),
  validate(bookAppointmentSchema),
  appointmentController.bookAppointment
);

router.get('/patient/me', authorize('patient'), appointmentController.getMyAppointmentsAsPatient);
router.get('/doctor/me', authorize('doctor'), appointmentController.getMyAppointmentsAsDoctor);

router.patch('/:id/confirm', authorize('doctor'), appointmentController.confirmAppointment);
router.patch('/:id/complete', authorize('doctor'), appointmentController.completeAppointment);
router.patch('/:id/no-show', authorize('doctor'), appointmentController.markNoShow);
router.patch(
  '/:id/cancel',
  validate(cancelAppointmentSchema),
  appointmentController.cancelAppointment
); // patient, doctor, or admin — ownership checked in service layer
