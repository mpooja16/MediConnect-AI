const express = require('express');
const prescriptionController = require('./prescription.controller');
const { protect } = require('../../middlewares/auth.middleware');
const { authorize } = require('../../middlewares/rbac.middleware');
const validate = require('../../middlewares/validate.middleware');
const { issuePrescriptionSchema } = require('./prescription.validation');

const router = express.Router();

router.use(protect);

router.post('/', authorize('doctor'), validate(issuePrescriptionSchema), prescriptionController.issue);
router.get('/me', authorize('patient'), prescriptionController.getMyPrescriptions);
router.get('/:id', prescriptionController.getById); // ownership checked in service
router.get('/:id/verify', prescriptionController.verifyIntegrity);

module.exports = router;