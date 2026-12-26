const AppError = require('../../utils/AppError');
const emrRepository = require('./emr.repository');
const appointmentRepository = require('../appointments/appointment.repository');
const { uploadToCloudinary } = require('../../utils/cloudinaryUpload');
const aiService = require('../ai/ai.service');
const logger = require('../../config/logger');

class EMRService {
  async createEntry(doctorId, data) {
    // Verify this doctor actually has (or had) an appointment relationship
    // with this patient — cannot fabricate a medical record for a stranger.
    if (data.appointment) {
      const appointment = await appointmentRepository.findById(data.appointment);
      if (!appointment) throw new AppError('Referenced appointment not found', 404, 'APPOINTMENT_NOT_FOUND');
      if (String(appointment.doctor._id) !== String(doctorId)) {
        throw new AppError('You can only create records for your own appointments', 403, 'FORBIDDEN');
      }
      if (String(appointment.patient._id) !== String(data.patient)) {
        throw new AppError('Patient does not match the referenced appointment', 400, 'PATIENT_MISMATCH');
      }
    }

    const emr = await emrRepository.create({ ...data, doctor: doctorId });
    return emrRepository.findById(emr._id);
  }

  async getById(userId, userRole, emrId) {
    const emr = await emrRepository.findById(emrId);
    if (!emr) throw new AppError('Medical record not found', 404, 'EMR_NOT_FOUND');

    await this._assertCanAccess(userId, userRole, emr);

    return emr;
  }

  async getPatientHistory(requesterId, requesterRole, patientId, filters) {
    if (requesterRole === 'patient' && String(requesterId) !== String(patientId)) {
      throw new AppError('You can only view your own medical history', 403, 'FORBIDDEN');
    }

    if (requesterRole === 'doctor') {
      const hasTreated = await emrRepository.findByDoctorForPatient(requesterId, patientId);
      if (!hasTreated) {
        throw new AppError(
          'You do not have a treatment relationship with this patient',
          403,
          'NO_TREATMENT_RELATIONSHIP'
        );
      }
    }

    return emrRepository.findForPatient(patientId, filters);
  }

  async uploadLabReport(doctorId, emrId, fileBuffer, testName) {
    const emr = await emrRepository.findById(emrId);
    if (!emr) throw new AppError('Medical record not found', 404, 'EMR_NOT_FOUND');
    if (String(emr.doctor._id) !== String(doctorId)) {
      throw new AppError('You can only add reports to your own records', 403, 'FORBIDDEN');
    }

    const { url, publicId } = await uploadToCloudinary(fileBuffer, 'mediconnect/lab-reports', 'raw');

    // AI summarization — best-effort, non-blocking for the main response
    let aiSummary = null;
    try {
      aiSummary = await aiService.summarizeLabReport(fileBuffer);
    } catch (err) {
      logger.error(`AI lab report summarization failed: ${err.message}`);
      // Deliberately swallow — a failed AI summary should never block the
      // actual report upload, which is the critical operation here.
    }

    return emrRepository.addLabReport(emrId, {
      testName,
      fileUrl: url,
      publicId,
      aiSummary,
    });
  }

  async addAttachment(doctorId, emrId, fileBuffer, fileName, fileType) {
    const emr = await emrRepository.findById(emrId);
    if (!emr) throw new AppError('Medical record not found', 404, 'EMR_NOT_FOUND');
    if (String(emr.doctor._id) !== String(doctorId)) {
      throw new AppError('You can only add attachments to your own records', 403, 'FORBIDDEN');
    }

    const resourceType = fileType === 'image' ? 'image' : 'raw';
    const { url, publicId } = await uploadToCloudinary(fileBuffer, 'mediconnect/emr-attachments', resourceType);

    return emrRepository.addAttachment(emrId, { name: fileName, url, publicId, type: fileType });
  }

  async updateClinicalNotes(doctorId, emrId, clinicalNotes) {
    const emr = await emrRepository.findById(emrId);
    if (!emr) throw new AppError('Medical record not found', 404, 'EMR_NOT_FOUND');
    if (String(emr.doctor._id) !== String(doctorId)) {
      throw new AppError('You can only edit your own clinical notes', 403, 'FORBIDDEN');
    }
    return emrRepository.update(emrId, { clinicalNotes });
  }

  // ── Private: central access-control check for reading a single EMR entry ──
  async _assertCanAccess(userId, userRole, emr) {
    if (userRole === 'admin') return; // admins can access for compliance/audit purposes

    if (userRole === 'patient') {
      if (String(emr.patient._id) !== String(userId)) {
        throw new AppError('You do not have permission to view this record', 403, 'FORBIDDEN');
      }
      return;
    }

    if (userRole === 'doctor') {
      // A doctor can view this specific record only if THEY authored it,
      // OR they have a separate treatment relationship with this patient.
      if (String(emr.doctor._id) === String(userId)) return;

      const hasTreated = await emrRepository.findByDoctorForPatient(userId, emr.patient._id);
      if (!hasTreated) {
        throw new AppError(
          'You do not have a treatment relationship with this patient',
          403,
          'NO_TREATMENT_RELATIONSHIP'
        );
      }
      return;
    }

    throw new AppError('Access denied', 403, 'FORBIDDEN');
  }
}

module.exports = new EMRService();