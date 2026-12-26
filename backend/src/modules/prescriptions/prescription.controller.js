const catchAsync = require('../../utils/catchAsync');
const { sendSuccess } = require('../../utils/apiResponse');
const prescriptionService = require('./prescription.service');

exports.issue = catchAsync(async (req, res) => {
  const prescription = await prescriptionService.issue(req.user.id, req.body);
  sendSuccess(res, { statusCode: 201, message: 'Prescription issued', data: { prescription } });
});

exports.getById = catchAsync(async (req, res) => {
  const prescription = await prescriptionService.getById(req.user.id, req.user.role, req.params.id);
  sendSuccess(res, { data: { prescription } });
});

exports.getMyPrescriptions = catchAsync(async (req, res) => {
  const result = await prescriptionService.getPatientPrescriptions(req.user.id, req.query);
  sendSuccess(res, { data: { prescriptions: result.prescriptions }, meta: result.meta });
});

exports.verifyIntegrity = catchAsync(async (req, res) => {
  const isValid = await prescriptionService.verifyIntegrity(req.params.id);
  sendSuccess(res, { data: { isValid } });
});