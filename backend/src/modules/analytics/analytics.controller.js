const catchAsync = require('../../utils/catchAsync');
const { sendSuccess } = require('../../utils/apiResponse');
const analyticsService = require('./analytics.service');

exports.getHospitalDashboard = catchAsync(async (req, res) => {
  const data = await analyticsService.getHospitalDashboard(req.query);
  sendSuccess(res, { data });
});

exports.getMyDoctorDashboard = catchAsync(async (req, res) => {
  const data = await analyticsService.getDoctorDashboard(req.user.id, req.query);
  sendSuccess(res, { data });
});