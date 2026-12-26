const catchAsync = require('../../utils/catchAsync');
const { sendSuccess } = require('../../utils/apiResponse');
const departmentService = require('./department.service');

exports.create = catchAsync(async (req, res) => {
  const department = await departmentService.create(req.body);
  sendSuccess(res, { statusCode: 201, message: 'Department created', data: { department } });
});

exports.list = catchAsync(async (req, res) => {
  const departments = await departmentService.list(req.query.activeOnly !== 'false');
  sendSuccess(res, { data: { departments } });
});

exports.getById = catchAsync(async (req, res) => {
  const department = await departmentService.getById(req.params.id);
  sendSuccess(res, { data: { department } });
});

exports.update = catchAsync(async (req, res) => {
  const department = await departmentService.update(req.params.id, req.body);
  sendSuccess(res, { message: 'Department updated', data: { department } });
});

exports.deactivate = catchAsync(async (req, res) => {
  await departmentService.deactivate(req.params.id);
  sendSuccess(res, { message: 'Department deactivated' });
});