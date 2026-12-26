const catchAsync = require('../../utils/catchAsync');
const { sendSuccess } = require('../../utils/apiResponse');
const patientService = require('./patient.service');

exports.getMedicalProfile = catchAsync(async (req, res) => {
  const patient = await patientService.getById(req.user.id);
  sendSuccess(res, { data: { patient } });
});

exports.updateMedicalInfo = catchAsync(async (req, res) => {
  const patient = await patientService.updateMedicalInfo(req.user.id, req.body);
  sendSuccess(res, { message: 'Medical information updated', data: { patient } });
});

exports.addMedicineReminder = catchAsync(async (req, res) => {
  const patient = await patientService.addMedicineReminder(req.user.id, req.body);
  sendSuccess(res, { statusCode: 201, message: 'Reminder added', data: { patient } });
});

exports.updateMedicineReminder = catchAsync(async (req, res) => {
  const patient = await patientService.updateMedicineReminder(
    req.user.id,
    req.params.reminderId,
    req.body
  );
  sendSuccess(res, { message: 'Reminder updated', data: { patient } });
});

exports.removeMedicineReminder = catchAsync(async (req, res) => {
  await patientService.removeMedicineReminder(req.user.id, req.params.reminderId);
  sendSuccess(res, { message: 'Reminder removed' });
});
