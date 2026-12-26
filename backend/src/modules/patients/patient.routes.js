const express = require('express');
const patientController = require('./patient.controller');
const { protect } = require('../../middlewares/auth.middleware');
const { authorize } = require('../../middlewares/rbac.middleware');
const validate = require('../../middlewares/validate.middleware');
const {
  updateMedicalInfoSchema,
  medicineReminderSchema,
} = require('./patient.validation');

const router = express.Router();

router.use(protect, authorize('patient')); // this entire module is patient-self-service

router.get('/me/medical-profile', patientController.getMedicalProfile);
router.patch(
  '/me/medical-profile',
  validate(updateMedicalInfoSchema),
  patientController.updateMedicalInfo
);
router.post(
  '/me/reminders',
  validate(medicineReminderSchema),
  patientController.addMedicineReminder
);
router.patch('/me/reminders/:reminderId', patientController.updateMedicineReminder);
router.delete('/me/reminders/:reminderId', patientController.removeMedicineReminder);

module.exports = router;
