const catchAsync = require('../../utils/catchAsync');
const { sendSuccess } = require('../../utils/apiResponse');
const feedbackService = require('./feedback.service');

exports.submit = catchAsync(async (req, res) => {
  const feedback = await feedbackService.submit(req.user.id, req.body);
  sendSuccess(res, { statusCode: 201, message: 'Thank you for your feedback', data: { feedback } });
});

exports.getForDoctor = catchAsync(async (req, res) => {
  const result = await feedbackService.getForDoctor(req.params.doctorId, req.query);
  sendSuccess(res, { data: { feedback: result.feedback }, meta: result.meta });
});

// ── Admin ──
exports.listFlagged = catchAsync(async (req, res) => {
  const feedback = await feedbackService.listFlagged();
  sendSuccess(res, { data: { feedback } });
});

exports.approveFlagged = catchAsync(async (req, res) => {
  const feedback = await feedbackService.approveFlagged(req.params.id);
  sendSuccess(res, { message: 'Feedback approved', data: { feedback } });
});

exports.removeFeedback = catchAsync(async (req, res) => {
  await feedbackService.removeFeedback(req.params.id);
  sendSuccess(res, { message: 'Feedback removed' });
});