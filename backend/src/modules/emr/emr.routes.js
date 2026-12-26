const express = require('express');
const emrController = require('./emr.controller');
const { protect } = require('../../middlewares/auth.middleware');
const { authorize } = require('../../middlewares/rbac.middleware');
const { uploadLabReport, uploadDocument } = require('../../middlewares/upload.middleware');
const validate = require('../../middlewares/validate.middleware');
const { createEMRSchema, clinicalNotesSchema } = require('./emr.validation');

const router = express.Router();

router.use(protect);

router.post('/', authorize('doctor'), validate(createEMRSchema), emrController.createEntry);
router.get('/me', authorize('patient'), emrController.getMyHistory);
router.get('/patient/:patientId', authorize('doctor', 'admin'), emrController.getPatientHistory);
router.get('/:id', emrController.getById); // ownership/relationship checked in service

router.post(
  '/:id/lab-reports',
  authorize('doctor'),
  uploadLabReport,
  emrController.uploadLabReport
);
router.post(
  '/:id/attachments',
  authorize('doctor'),
  uploadDocument,
  emrController.addAttachment
);
router.patch(
  '/:id/clinical-notes',
  authorize('doctor'),
  validate(clinicalNotesSchema),
  emrController.updateClinicalNotes
);

module.exports = router;