const Patient = require('./patient.model');

class PatientRepository {
  async findById(id) {
    return Patient.findById(id);
  }

  async updateMedicalInfo(id, updates) {
    return Patient.findByIdAndUpdate(id, updates, { new: true, runValidators: true });
  }

  async addMedicineReminder(id, reminder) {
    return Patient.findByIdAndUpdate(
      id,
      { $push: { medicineReminders: reminder } },
      { new: true }
    );
  }

  async updateMedicineReminder(patientId, reminderId, updates) {
    const setObj = {};
    for (const key in updates) {
      setObj[`medicineReminders.$.${key}`] = updates[key];
    }
    return Patient.findOneAndUpdate(
      { _id: patientId, 'medicineReminders._id': reminderId },
      { $set: setObj },
      { new: true }
    );
  }

  async removeMedicineReminder(patientId, reminderId) {
    return Patient.findByIdAndUpdate(
      patientId,
      { $pull: { medicineReminders: { _id: reminderId } } },
      { new: true }
    );
  }

  async getActiveReminders() {
    // Used by the cron job (Part 6) to find all reminders due "now"
    return Patient.find({ 'medicineReminders.isActive': true }).select(
      'name email phone medicineReminders'
    );
  }
}

module.exports = new PatientRepository();
