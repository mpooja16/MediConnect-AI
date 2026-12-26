const catchAsync = require('../../utils/catchAsync');
const { sendSuccess } = require('../../utils/apiResponse');
const AppError = require('../../utils/AppError');
const emrService = require('./emr.service');

exports.createEntry = catchAsync(async (req, res) => {
  const emr = await emrService.createEntry(req.user.id, req.body);
  sendSuccess(res, { statusCode: 201, message: 'Medical record created', data: { emr } });
});

exports.getById = catchAsync(async (req, res) => {
  const emr = await emrService.getById(req.user.id, req.user.role, req.params.id);
  sendSuccess(res, { data: { emr } });
});

exports.getPatientHistory = catchAsync(async (req, res) => {
  const result = await emrService.getPatientHistory(
    req.user.id,
    req.user.role,
    req.params.patientId,
    req.query
  );
  sendSuccess(res, { data: { records: result.records }, meta: result.meta });
});

exports.getMyHistory = catchAsync(async (req, res) => {
  const result = await emrService.getPatientHistory(req.user.id, req.user.role, req.user.id, req.query);
  sendSuccess(res, { data: { records: result.records }, meta: result.meta });
});

exports.uploadLabReport = catchAsync(async (req, res, next) => {
  if (!req.file) return next(new AppError('No file uploaded', 400, 'NO_FILE'));
  const emr = await emrService.uploadLabReport(
    req.user.id,
    req.params.id,
    req.file.buffer,
    req.body.testName
  );
  sendSuccess(res, { message: 'Lab report uploaded', data: { emr } });
});

exports.addAttachment = catchAsync(async (req, res, next) => {
  if (!req.file) return next(new AppError('No file uploaded', 400, 'NO_FILE'));
  const emr = await emrService.addAttachment(
    req.user.id,
    req.params.id,
    req.file.buffer,
    req.file.originalname,
    req.file.mimetype.startsWith('image') ? 'image' : req.file.mimetype === 'application/pdf' ? 'pdf' : 'document'
  );
  sendSuccess(res, { message: 'Attachment added', data: { emr } });
});

exports.updateClinicalNotes = catchAsync(async (req, res) => {
  const emr = await emrService.updateClinicalNotes(req.user.id, req.params.id, req.body.clinicalNotes);
  sendSuccess(res, { message: 'Clinical notes updated', data: { emr } });
});