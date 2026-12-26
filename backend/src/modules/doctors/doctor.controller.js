const catchAsync = require('../../utils/catchAsync');
const { sendSuccess } = require('../../utils/apiResponse');
const doctorService = require('./doctor.service');

exports.search = catchAsync(async (req, res) => {
  const result = await doctorService.search(req.query);
  sendSuccess(res, { data: { doctors: result.doctors }, meta: result.meta });
});

exports.getById = catchAsync(async (req, res) => {
  const doctor = await doctorService.getById(req.params.id);
  sendSuccess(res, { data: { doctor } });
});

exports.updateMyProfile = catchAsync(async (req, res) => {
  const doctor = await doctorService.updateProfile(req.user.id, req.body);
  sendSuccess(res, { message: 'Profile updated', data: { doctor } });
});

exports.updateMyWorkingHours = catchAsync(async (req, res) => {
  const doctor = await doctorService.updateWorkingHours(req.user.id, req.body.workingHours);
  sendSuccess(res, { message: 'Working hours updated', data: { doctor } });
});

exports.addBlockedDate = catchAsync(async (req, res) => {
  const { date, reason } = req.body;
  const doctor = await doctorService.addBlockedDate(req.user.id, date, reason);
  sendSuccess(res, { statusCode: 201, message: 'Blocked date added', data: { doctor } });
});

exports.uploadVerificationDoc = catchAsync(async (req, res, next) => {
  const AppError = require('../../utils/AppError');
  if (!req.files || req.files.length === 0) {
    return next(new AppError('No files uploaded', 400, 'NO_FILE'));
  }
  let doctor;
  for (const file of req.files) {
    doctor = await doctorService.uploadVerificationDocument(req.user.id, file.buffer);
  }
  sendSuccess(res, { message: 'Verification documents uploaded', data: { doctor } });
});

// ── Admin ──
exports.listPendingVerification = catchAsync(async (req, res) => {
  const doctors = await doctorService.listPendingVerification();
  sendSuccess(res, { data: { doctors } });
});

exports.verifyDoctor = catchAsync(async (req, res) => {
  const doctor = await doctorService.verifyDoctor(req.params.id);
  sendSuccess(res, { message: 'Doctor verified successfully', data: { doctor } });
});

exports.rejectDoctor = catchAsync(async (req, res) => {
  const doctor = await doctorService.rejectDoctor(req.params.id, req.body.reason);
  sendSuccess(res, { message: 'Doctor application rejected', data: { doctor } });
});
