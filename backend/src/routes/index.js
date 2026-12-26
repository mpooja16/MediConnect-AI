const express = require('express');

const authRoutes = require('../modules/auth/auth.routes');
const userRoutes = require('../modules/users/user.routes');
const patientRoutes = require('../modules/patients/patient.routes');
const doctorRoutes = require('../modules/doctors/doctor.routes');
const departmentRoutes = require('../modules/departments/department.routes');
const appointmentRoutes = require('../modules/appointments/appointment.routes');
const emrRoutes = require('../modules/emr/emr.routes');
const prescriptionRoutes = require('../modules/prescriptions/prescription.routes');
const notificationRoutes = require('../modules/notifications/notification.routes');
const feedbackRoutes = require('../modules/feedback/feedback.routes');
const analyticsRoutes = require('../modules/analytics/analytics.routes');
const aiRoutes = require('../modules/ai/ai.routes');
const adminRoutes = require('../modules/admin/admin.routes');

const router = express.Router();

// Lightweight health check — excluded from rate limiting (Part 5 §1) and auth,
// used by Render/Vercel/load balancers and uptime monitors.
router.get('/health', (req, res) => {
  res.status(200).json({ success: true, message: 'MediConnect AI API is healthy', timestamp: new Date().toISOString() });
});

router.use('/auth', authRoutes);
router.use('/users', userRoutes);
router.use('/patients', patientRoutes);
router.use('/doctors', doctorRoutes);
router.use('/departments', departmentRoutes);
router.use('/appointments', appointmentRoutes);
router.use('/emr', emrRoutes);
router.use('/prescriptions', prescriptionRoutes);
router.use('/notifications', notificationRoutes);
router.use('/feedback', feedbackRoutes);
router.use('/analytics', analyticsRoutes);
router.use('/ai', aiRoutes);
router.use('/admin', adminRoutes);

module.exports = router;