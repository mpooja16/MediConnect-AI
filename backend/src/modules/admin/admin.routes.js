const express = require('express');
const adminController = require('./admin.controller');
const { protect } = require('../../middlewares/auth.middleware');
const { authorize } = require('../../middlewares/rbac.middleware');
const validate = require('../../middlewares/validate.middleware');
const { updateSystemConfigSchema, createAdminSchema } = require('./admin.validation');

const router = express.Router();

router.use(protect, authorize('admin')); // EVERY route in this file is admin-only

router.get('/system-config', adminController.getSystemConfig);
router.patch('/system-config', validate(updateSystemConfigSchema), adminController.updateSystemConfig);
router.post('/create-admin', validate(createAdminSchema), adminController.createAdmin);

module.exports = router;