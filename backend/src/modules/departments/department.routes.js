const express = require('express');
const departmentController = require('./department.controller');
const { protect } = require('../../middlewares/auth.middleware');
const { authorize } = require('../../middlewares/rbac.middleware');
const validate = require('../../middlewares/validate.middleware');
const { createDepartmentSchema, updateDepartmentSchema } = require('./department.validation');

const router = express.Router();

router.get('/', departmentController.list); // public — patients need this to filter doctor search
router.get('/:id', departmentController.getById);

router.use(protect, authorize('admin'));
router.post('/', validate(createDepartmentSchema), departmentController.create);
router.patch('/:id', validate(updateDepartmentSchema), departmentController.update);
router.delete('/:id', departmentController.deactivate);

module.exports = router;