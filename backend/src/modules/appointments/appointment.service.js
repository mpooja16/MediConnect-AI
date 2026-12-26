const AppError = require('../../utils/AppError');
const appointmentRepository = require('./appointment.repository');
const doctorRepository = require('../doctors/doctor.repository');
const notificationService = require('../notifications/notification.service');
const {
  generateSlotsForDate,
  filterAvailableSlots,
  filterPastSlots,
} = require('./slotGenerator.service');

const MAX_ACTIVE_APPOINTMENTS_PER_DOCTOR_PATIENT_PAIR = 1;
const CANCELLATION_WINDOW_HOURS = 4;

class AppointmentService {
  async getAvailableSlots(doctorId, date) {
    const doctor = await doctorRepository.findById(doctorId);
    if (!doctor) throw new AppError('Doctor not found', 404, 'DOCTOR_NOT_FOUND');
    if (!doctor.isVerified) {
      throw new AppError('This doctor is not yet available for booking', 400, 'DOCTOR_NOT_VERIFIED');
    }

    const requestedDate = new Date(date);
    const dayStart = new Date(requestedDate.setHours(0, 0, 0, 0));
    const dayEnd = new Date(requestedDate.setHours(23, 59, 59, 999));

    const isDateBlocked = doctor.blockedDates.some(
      (bd) => new Date(bd.date).toDateString() === new Date(date).toDateString()
    );

    const allSlots = generateSlotsForDate(doctor.workingHours, date);
    const bookedAppointments = await appointmentRepository.findByDoctorAndDateRange(
      doctorId,
      dayStart,
      dayEnd
    );

    let availableSlots = filterAvailableSlots(allSlots, bookedAppointments, isDateBlocked);
    availableSlots = filterPastSlots(availableSlots, date);

    return availableSlots;
  }

  async bookAppointment(patientId, { doctorId, departmentId, appointmentDate, startTime, endTime, reasonForVisit, type }) {
    const doctor = await doctorRepository.findById(doctorId);
    if (!doctor) throw new AppError('Doctor not found', 404, 'DOCTOR_NOT_FOUND');
    if (!doctor.isVerified) {
      throw new AppError('This doctor is not available for booking', 400, 'DOCTOR_NOT_VERIFIED');
    }

    // Re-validate the requested slot is actually still available (defense against
    // stale client-side data — the client fetched slots a few seconds/minutes ago).
    const availableSlots = await this.getAvailableSlots(doctorId, appointmentDate);
    const slotStillAvailable = availableSlots.some((s) => s.startTime === startTime);
    if (!slotStillAvailable) {
      throw new AppError(
        'This slot is no longer available. Please choose another time.',
        409,
        'SLOT_UNAVAILABLE'
      );
    }

    // Business rule: prevent a patient from stacking multiple pending appointments
    // with the same doctor (reduces no-show clutter and scheduling abuse)
    const existingCount = await appointmentRepository.countUpcomingForPatientWithDoctor(patientId, doctorId);
    if (existingCount >= MAX_ACTIVE_APPOINTMENTS_PER_DOCTOR_PATIENT_PAIR) {
      throw new AppError(
        'You already have an upcoming appointment with this doctor',
        409,
        'DUPLICATE_APPOINTMENT'
      );
    }

    let appointment;
    try {
      appointment = await appointmentRepository.create({
        patient: patientId,
        doctor: doctorId,
        department: departmentId,
        appointmentDate,
        startTime,
        endTime,
        reasonForVisit,
        type: type || 'in_person',
        status: 'pending',
      });
    } catch (err) {
      // Catches the DB-level partial unique index violation (Part 2 §3.5) —
      // this is the race-condition safety net: two patients hit this service
      // for the same slot simultaneously; the availableSlots check above can't
      // fully prevent this on its own, but the unique index guarantees only
      // ONE write actually succeeds.
      if (err.code === 11000) {
        throw new AppError(
          'This slot was just booked by another patient. Please choose another time.',
          409,
          'SLOT_UNAVAILABLE'
        );
      }
      throw err;
    }

    // Fire notifications to both parties (non-blocking)
    notificationService
      .notify(doctorId, {
        type: 'appointment_booked',
        title: 'New Appointment Request',
        message: `A new appointment request for ${appointmentDate} at ${startTime}`,
        relatedEntity: { entityType: 'Appointment', entityId: appointment._id },
      })
      .catch(console.error);

    return appointmentRepository.findById(appointment._id);
  }

  async confirmAppointment(doctorId, appointmentId) {
    const appointment = await this._getOwnedAppointment(appointmentId, 'doctor', doctorId);
    if (appointment.status !== 'pending') {
      throw new AppError(`Cannot confirm an appointment with status '${appointment.status}'`, 400, 'INVALID_STATUS_TRANSITION');
    }

    const updated = await appointmentRepository.updateStatus(appointmentId, 'confirmed');

    notificationService
      .notify(appointment.patient._id, {
        type: 'appointment_confirmed',
        title: 'Appointment Confirmed',
        message: `Your appointment on ${appointment.appointmentDate.toDateString()} has been confirmed`,
        relatedEntity: { entityType: 'Appointment', entityId: appointmentId },
      })
      .catch(console.error);

    return updated;
  }

  async cancelAppointment(userId, userRole, appointmentId, reason) {
    const appointment = await appointmentRepository.findById(appointmentId);
    if (!appointment) throw new AppError('Appointment not found', 404, 'APPOINTMENT_NOT_FOUND');

    const isOwner =
      String(appointment.patient._id) === String(userId) ||
      String(appointment.doctor._id) === String(userId);
    if (!isOwner && userRole !== 'admin') {
      throw new AppError('You do not have permission to cancel this appointment', 403, 'FORBIDDEN');
    }

    if (['completed', 'cancelled', 'no_show'].includes(appointment.status)) {
      throw new AppError(`Cannot cancel an appointment with status '${appointment.status}'`, 400, 'INVALID_STATUS_TRANSITION');
    }

    // Enforce cancellation window ONLY for patients (doctors/admin can cancel anytime,
    // e.g. doctor emergency — patients get a shorter grace period to prevent last-minute
    // no-shows disguised as "cancellations")
    if (userRole === 'patient') {
      const appointmentDateTime = new Date(
        `${appointment.appointmentDate.toISOString().split('T')[0]}T${appointment.startTime}`
      );
      const hoursUntilAppointment = (appointmentDateTime - new Date()) / (1000 * 60 * 60);
      if (hoursUntilAppointment < CANCELLATION_WINDOW_HOURS) {
        throw new AppError(
          `Appointments can only be cancelled at least ${CANCELLATION_WINDOW_HOURS} hours in advance`,
          400,
          'CANCELLATION_WINDOW_PASSED'
        );
      }
    }

    const updated = await appointmentRepository.updateStatus(appointmentId, 'cancelled', {
      cancellationReason: reason,
      cancelledBy: userId,
    });

    const notifyUserId =
      String(appointment.patient._id) === String(userId)
        ? appointment.doctor._id
        : appointment.patient._id;

    notificationService
      .notify(notifyUserId, {
        type: 'appointment_cancelled',
        title: 'Appointment Cancelled',
        message: `The appointment on ${appointment.appointmentDate.toDateString()} was cancelled`,
        relatedEntity: { entityType: 'Appointment', entityId: appointmentId },
      })
      .catch(console.error);

    return updated;
  }

  async completeAppointment(doctorId, appointmentId) {
    const appointment = await this._getOwnedAppointment(appointmentId, 'doctor', doctorId);
    if (!['confirmed', 'in_progress'].includes(appointment.status)) {
      throw new AppError(`Cannot complete an appointment with status '${appointment.status}'`, 400, 'INVALID_STATUS_TRANSITION');
    }
    return appointmentRepository.updateStatus(appointmentId, 'completed');
  }

  async markNoShow(doctorId, appointmentId) {
    const appointment = await this._getOwnedAppointment(appointmentId, 'doctor', doctorId);
    if (appointment.status !== 'confirmed') {
      throw new AppError('Only confirmed appointments can be marked as no-show', 400, 'INVALID_STATUS_TRANSITION');
    }
    return appointmentRepository.updateStatus(appointmentId, 'no_show');
  }

  async getPatientAppointments(patientId, filters) {
    return appointmentRepository.findForPatient(patientId, filters);
  }

  async getDoctorAppointments(doctorId, filters) {
    return appointmentRepository.findForDoctor(doctorId, filters);
  }

  // ── Private helper: fetch appointment and verify caller owns it (as doctor) ──
  async _getOwnedAppointment(appointmentId, ownerRole, ownerId) {
    const appointment = await appointmentRepository.findById(appointmentId);
    if (!appointment) throw new AppError('Appointment not found', 404, 'APPOINTMENT_NOT_FOUND');

    const ownerField = ownerRole === 'doctor' ? appointment.doctor._id : appointment.patient._id;
    if (String(ownerField) !== String(ownerId)) {
      throw new AppError('You do not have permission to modify this appointment', 403, 'FORBIDDEN');
    }
    return appointment;
  }
}

module.exports = new AppointmentService();
