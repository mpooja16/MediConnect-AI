const express = require('express');
const userController = require('./user.controller');
const { protect } = require('../../middlewares/auth.middleware');
const { authorize } = require('../../middlewares/rbac.middleware');
const { uploadAvatar } = require('../../middlewares/upload.middleware');
const validate = require('../../middlewares/validate.middleware');
const { updateProfileSchema } = require('./user.validation');

const router = express.Router();

router.use(protect); // everything below requires authentication

router.get('/me', userController.getMyProfile);
router.patch('/me', validate(updateProfileSchema), userController.updateMyProfile);
router.patch('/me/avatar', uploadAvatar, userController.updateMyAvatar);
router.delete('/me', userController.deactivateMyAccount);

// Admin-only routes
router.get('/', authorize('admin'), userController.listUsers);
router.patch('/:id/deactivate', authorize('admin'), userController.adminDeactivateUser);
router.patch('/:id/reactivate', authorize('admin'), userController.adminReactivateUser);

module.exports = router;
