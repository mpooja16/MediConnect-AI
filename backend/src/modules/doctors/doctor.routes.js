const express = require('express');
const doctorController = require('./doctor.controller');
const { protect } = require('../../middlewares/auth.middleware');
const { authorize } = require('../../middlewares/rbac.middleware');
const { uploadDocument } = require('../../middlewares/upload.middleware');
const validate = require('../../middlewares/validate.middleware');
const {
  updateDoctorProfileSchema,
  workingHoursSchema,
  blockedDateSchema,
} = require('./doctor.validation');

const router = express.Router();

// Public — patients browsing for a doctor (no auth required to search)
router.get('/', doctorController.search);
router.get('/:id', doctorController.getById);

// Doctor self-service
router.use(protect);
router.patch(
  '/me/profile',
  authorize('doctor'),
  validate(updateDoctorProfileSchema),
  doctorController.updateMyProfile
);
router.patch(
  '/me/working-hours',
  authorize('doctor'),
  validate(workingHoursSchema),
  doctorController.updateMyWorkingHours
);
router.post(
  '/me/blocked-dates',
  authorize('doctor'),
  validate(blockedDateSchema),
  doctorController.addBlockedDate
);
router.post(
  '/me/verification-documents',
  authorize('doctor'),
  uploadDocument,
  doctorController.uploadVerificationDoc
);

// Admin — verification workflow
router.get('/admin/pending-verification', authorize('admin'), doctorController.listPendingVerification);
router.patch('/admin/:id/verify', authorize('admin'), doctorController.verifyDoctor);
router.patch('/admin/:id/reject', authorize('admin'), doctorController.rejectDoctor);

module.exports = router;
