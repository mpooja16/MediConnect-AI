const express = require('express');
const analyticsController = require('./analytics.controller');
const { protect } = require('../../middlewares/auth.middleware');
const { authorize } = require('../../middlewares/rbac.middleware');

const router = express.Router();
router.use(protect);

router.get('/hospital-dashboard', authorize('admin'), analyticsController.getHospitalDashboard);
router.get('/doctor-dashboard/me', authorize('doctor'), analyticsController.getMyDoctorDashboard);

module.exports = router;