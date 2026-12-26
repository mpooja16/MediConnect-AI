const express = require('express');
const feedbackController = require('./feedback.controller');
const { protect } = require('../../middlewares/auth.middleware');
const { authorize } = require('../../middlewares/rbac.middleware');
const validate = require('../../middlewares/validate.middleware');
const { submitFeedbackSchema } = require('./feedback.validation');

const router = express.Router();

router.get('/doctor/:doctorId', feedbackController.getForDoctor); // public — helps patients choose

router.use(protect);
router.post('/', authorize('patient'), validate(submitFeedbackSchema), feedbackController.submit);

router.get('/admin/flagged', authorize('admin'), feedbackController.listFlagged);
router.patch('/admin/:id/approve', authorize('admin'), feedbackController.approveFlagged);
router.delete('/admin/:id', authorize('admin'), feedbackController.removeFeedback);

module.exports = router;