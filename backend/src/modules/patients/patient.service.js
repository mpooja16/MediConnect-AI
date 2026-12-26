const AppError = require('../../utils/AppError');
const patientRepository = require('./patient.repository');

const ALLOWED_MEDICAL_UPDATE_FIELDS = [
  'allergies',
  'chronicConditions',
  'currentMedications',
  'insuranceInfo',
  'emergencyContact',
  'address',
  'preferredLanguage',
];

class PatientService {
  async getById(id) {
    const patient = await patientRepository.findById(id);
    if (!patient) throw new AppError('Patient not found', 404, 'PATIENT_NOT_FOUND');
    return patient;
  }

  async updateMedicalInfo(patientId, updates) {
    const safeUpdates = {};
    for (const field of ALLOWED_MEDICAL_UPDATE_FIELDS) {
      if (updates[field] !== undefined) safeUpdates[field] = updates[field];
    }
    const patient = await patientRepository.updateMedicalInfo(patientId, safeUpdates);
    if (!patient) throw new AppError('Patient not found', 404, 'PATIENT_NOT_FOUND');
    return patient;
  }

  async addMedicineReminder(patientId, reminderData) {
    if (new Date(reminderData.startDate) > new Date(reminderData.endDate)) {
      throw new AppError('Start date must be before end date', 400, 'INVALID_DATE_RANGE');
    }
    return patientRepository.addMedicineReminder(patientId, reminderData);
  }

  async updateMedicineReminder(patientId, reminderId, updates) {
    const patient = await patientRepository.updateMedicineReminder(patientId, reminderId, updates);
    if (!patient) throw new AppError('Reminder not found', 404, 'REMINDER_NOT_FOUND');
    return patient;
  }

  async removeMedicineReminder(patientId, reminderId) {
    return patientRepository.removeMedicineReminder(patientId, reminderId);
  }
}

module.exports = new PatientService();
