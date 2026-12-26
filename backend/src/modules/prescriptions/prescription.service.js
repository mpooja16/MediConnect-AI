const crypto = require('crypto');
const AppError = require('../../utils/AppError');
const prescriptionRepository = require('./prescription.repository');
const emrRepository = require('../emr/emr.repository');
const pdfService = require('./prescriptionPdf.service');
const { uploadToCloudinary } = require('../../utils/cloudinaryUpload');
const notificationService = require('../notifications/notification.service');

class PrescriptionService {
  async issue(doctorId, data) {
    if (data.emr) {
      const emr = await emrRepository.findById(data.emr);
      if (!emr) throw new AppError('Referenced medical record not found', 404, 'EMR_NOT_FOUND');
      if (String(emr.doctor._id) !== String(doctorId)) {
        throw new AppError('You can only issue prescriptions for your own patient encounters', 403, 'FORBIDDEN');
      }
    }

    const signedAt = new Date();
    const hash = this._generateSignatureHash(doctorId, data, signedAt);

    const prescription = await prescriptionRepository.create({
      ...data,
      doctor: doctorId,
      digitalSignature: { doctorId, signedAt, hash },
    });

    // Generate PDF asynchronously — don't block the API response on PDF rendering
    this._generateAndAttachPdf(prescription._id).catch((err) =>
      console.error(`PDF generation failed for prescription ${prescription._id}: ${err.message}`)
    );

    notificationService
      .notify(data.patient, {
        type: 'new_prescription',
        title: 'New Prescription',
        message: 'Your doctor has issued a new prescription',
        relatedEntity: { entityType: 'Prescription', entityId: prescription._id },
      })
      .catch(console.error);

    return prescriptionRepository.findById(prescription._id);
  }

  async getById(userId, userRole, prescriptionId) {
    const prescription = await prescriptionRepository.findById(prescriptionId);
    if (!prescription) throw new AppError('Prescription not found', 404, 'PRESCRIPTION_NOT_FOUND');

    const isPatientOwner = userRole === 'patient' && String(prescription.patient._id) === String(userId);
    const isIssuingDoctor = userRole === 'doctor' && String(prescription.doctor._id) === String(userId);

    if (!isPatientOwner && !isIssuingDoctor && userRole !== 'admin') {
      throw new AppError('You do not have permission to view this prescription', 403, 'FORBIDDEN');
    }

    return prescription;
  }

  async getPatientPrescriptions(patientId, filters) {
    return prescriptionRepository.findForPatient(patientId, filters);
  }

  async verifyIntegrity(prescriptionId) {
    const prescription = await prescriptionRepository.findById(prescriptionId);
    if (!prescription) throw new AppError('Prescription not found', 404, 'PRESCRIPTION_NOT_FOUND');

    const expectedHash = this._generateSignatureHash(
      prescription.doctor._id,
      {
        patient: prescription.patient._id,
        medications: prescription.medications,
        issuedDate: prescription.issuedDate,
      },
      prescription.digitalSignature.signedAt
    );

    return expectedHash === prescription.digitalSignature.hash;
  }

  async _generateAndAttachPdf(prescriptionId) {
    const prescription = await prescriptionRepository.findById(prescriptionId);
    const pdfBuffer = await pdfService.generatePrescriptionPdf(prescription);
    const { url } = await uploadToCloudinary(pdfBuffer, 'mediconnect/prescriptions', 'raw');
    await prescriptionRepository.updatePdfUrl(prescriptionId, url);
  }

  _generateSignatureHash(doctorId, data, signedAt) {
    const payload = JSON.stringify({
      doctorId: String(doctorId),
      patient: String(data.patient),
      medications: data.medications,
      signedAt: signedAt.toISOString(),
    });
    return crypto.createHash('sha256').update(payload).digest('hex');
  }
}

module.exports = new PrescriptionService();
const interactionCheckerService = require('../ai-clinical/interactionChecker.service');

class PrescriptionService {
  async issue(doctorId, data) {
    // ... existing Part 7 validation (EMR ownership check) ...

    const Patient = require('../patients/patient.model');
    const patient = await Patient.findById(data.patient);

    // Run the interaction/allergy check BEFORE issuing — surface conflicts
    // to the doctor as warnings, but do NOT hard-block issuance; the
    // treating doctor retains final clinical judgment and authority.
    const allConflicts = [];
    for (const med of data.medications) {
      const conflicts = interactionCheckerService.checkForConflicts(med.name, patient);
      if (conflicts.length > 0) {
        allConflicts.push({ medication: med.name, conflicts });
      }
    }

    // ... existing prescription creation logic ...

    return {
      prescription: await prescriptionRepository.findById(prescription._id),
      conflictWarnings: allConflicts, // surfaced to frontend, never silently swallowed
    };
  }
}