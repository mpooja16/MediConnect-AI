const AppError = require('../../utils/AppError');
const doctorRepository = require('./doctor.repository');
const { uploadToCloudinary } = require('../../utils/cloudinaryUpload');
const emailService = require('../notifications/email.service');

const ALLOWED_DOCTOR_UPDATE_FIELDS = [
  'bio',
  'consultationFee',
  'languages',
  'qualifications',
];

class DoctorService {
  async getById(id) {
    const doctor = await doctorRepository.findById(id);
    if (!doctor) throw new AppError('Doctor not found', 404, 'DOCTOR_NOT_FOUND');
    return doctor;
  }

  async search(filters) {
    return doctorRepository.search(filters);
  }

  async updateProfile(doctorId, updates) {
    const safeUpdates = {};
    for (const field of ALLOWED_DOCTOR_UPDATE_FIELDS) {
      if (updates[field] !== undefined) safeUpdates[field] = updates[field];
    }
    return doctorRepository.updateProfile(doctorId, safeUpdates);
  }

  async updateWorkingHours(doctorId, workingHours) {
    this._validateWorkingHours(workingHours);
    return doctorRepository.updateWorkingHours(doctorId, workingHours);
  }

  async addBlockedDate(doctorId, date, reason) {
    return doctorRepository.addBlockedDate(doctorId, { date, reason });
  }

  async uploadVerificationDocument(doctorId, fileBuffer) {
    const { url, publicId } = await uploadToCloudinary(
      fileBuffer,
      'mediconnect/doctor-verification',
      'raw'
    );
    const doctor = await doctorRepository.updateProfile(doctorId, {
      $push: { verificationDocuments: { url, publicId } },
    });
    return doctor;
  }

  _validateWorkingHours(workingHours) {
    for (const slot of workingHours) {
      if (slot.startTime >= slot.endTime) {
        throw new AppError(
          `Invalid working hours for ${slot.day}: start time must be before end time`,
          400,
          'INVALID_WORKING_HOURS'
        );
      }
    }
    // Ensure no overlapping slots on the same day
    const byDay = {};
    for (const slot of workingHours) {
      if (!byDay[slot.day]) byDay[slot.day] = [];
      byDay[slot.day].push(slot);
    }
    for (const day in byDay) {
      const slots = byDay[day].sort((a, b) => a.startTime.localeCompare(b.startTime));
      for (let i = 1; i < slots.length; i++) {
        if (slots[i].startTime < slots[i - 1].endTime) {
          throw new AppError(`Overlapping working hours on ${day}`, 400, 'OVERLAPPING_HOURS');
        }
      }
    }
  }

  // ── Admin verification workflow ──
  async listPendingVerification() {
    return doctorRepository.findPendingVerification();
  }

  async verifyDoctor(doctorId) {
    const doctor = await doctorRepository.verify(doctorId);
    if (!doctor) throw new AppError('Doctor not found', 404, 'DOCTOR_NOT_FOUND');

    emailService
      .sendDoctorVerifiedEmail(doctor)
      .catch((err) => console.error(`Failed to send verification email: ${err.message}`));

    return doctor;
  }

  async rejectDoctor(doctorId, reason) {
    const doctor = await doctorRepository.reject(doctorId);
    if (!doctor) throw new AppError('Doctor not found', 404, 'DOCTOR_NOT_FOUND');

    emailService
      .sendDoctorRejectedEmail(doctor, reason)
      .catch((err) => console.error(`Failed to send rejection email: ${err.message}`));

    return doctor;
  }
}

module.exports = new DoctorService();
