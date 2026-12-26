const Appointment = require('../appointments/appointment.model');
const User = require('../users/user.model');
const Feedback = require('../feedback/feedback.model');
const mongoose = require('mongoose');

class AnalyticsService {
  /**
   * High-level hospital dashboard: counts, trends, breakdowns.
   * Runs several aggregations in parallel since they're independent.
   */
  async getHospitalDashboard({ startDate, endDate }) {
    const dateFilter = this._buildDateFilter(startDate, endDate);

    const [
      totalCounts,
      appointmentsByStatus,
      appointmentsTrend,
      departmentBreakdown,
      topRatedDoctors,
    ] = await Promise.all([
      this._getTotalCounts(),
      this._getAppointmentsByStatus(dateFilter),
      this._getAppointmentsTrend(dateFilter),
      this._getDepartmentBreakdown(dateFilter),
      this._getTopRatedDoctors(),
    ]);

    return {
      totalCounts,
      appointmentsByStatus,
      appointmentsTrend,
      departmentBreakdown,
      topRatedDoctors,
    };
  }

  async _getTotalCounts() {
    const [totalPatients, totalDoctors, totalAppointments, pendingVerifications] = await Promise.all([
      User.countDocuments({ role: 'patient', isActive: true }),
      User.countDocuments({ role: 'doctor', isActive: true }),
      Appointment.countDocuments(),
      User.countDocuments({ role: 'doctor', isVerified: false }),
    ]);
    return { totalPatients, totalDoctors, totalAppointments, pendingVerifications };
  }

  async _getAppointmentsByStatus(dateFilter) {
    const result = await Appointment.aggregate([
      { $match: dateFilter },
      { $group: { _id: '$status', count: { $sum: 1 } } },
      { $project: { _id: 0, status: '$_id', count: 1 } },
    ]);
    // Ensure every status appears even with 0 count, so the frontend chart
    // doesn't need to handle missing keys defensively.
    const allStatuses = ['pending', 'confirmed', 'in_progress', 'completed', 'cancelled', 'no_show'];
    const map = Object.fromEntries(result.map((r) => [r.status, r.count]));
    return allStatuses.map((status) => ({ status, count: map[status] || 0 }));
  }

  async _getAppointmentsTrend(dateFilter) {
    // Daily appointment volume — powers a line chart on the admin dashboard
    return Appointment.aggregate([
      { $match: dateFilter },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$appointmentDate' } },
          count: { $sum: 1 },
          completed: {
            $sum: { $cond: [{ $eq: ['$status', 'completed'] }, 1, 0] },
          },
          cancelled: {
            $sum: { $cond: [{ $eq: ['$status', 'cancelled'] }, 1, 0] },
          },
        },
      },
      { $sort: { _id: 1 } },
      { $project: { _id: 0, date: '$_id', count: 1, completed: 1, cancelled: 1 } },
    ]);
  }

  async _getDepartmentBreakdown(dateFilter) {
    return Appointment.aggregate([
      { $match: dateFilter },
      {
        $lookup: {
          from: 'departments',
          localField: 'department',
          foreignField: '_id',
          as: 'departmentInfo',
        },
      },
      { $unwind: '$departmentInfo' },
      {
        $group: {
          _id: '$departmentInfo.name',
          appointmentCount: { $sum: 1 },
        },
      },
      { $sort: { appointmentCount: -1 } },
      { $project: { _id: 0, department: '$_id', appointmentCount: 1 } },
    ]);
  }

  async _getTopRatedDoctors(limit = 5) {
    return User.find({ role: 'doctor', isVerified: true, isActive: true, totalReviews: { $gt: 0 } })
      .select('name specialization averageRating totalReviews avatar')
      .sort('-averageRating')
      .limit(limit);
  }

  /**
   * Doctor-facing analytics — their own performance dashboard.
   */
  async getDoctorDashboard(doctorId, { startDate, endDate }) {
    const dateFilter = { doctor: new mongoose.Types.ObjectId(doctorId), ...this._buildDateFilter(startDate, endDate) };

    const [statusBreakdown, trend, avgRatingData, noShowRate] = await Promise.all([
      Appointment.aggregate([
        { $match: dateFilter },
        { $group: { _id: '$status', count: { $sum: 1 } } },
      ]),
      Appointment.aggregate([
        { $match: dateFilter },
        {
          $group: {
            _id: { $dateToString: { format: '%Y-%m-%d', date: '$appointmentDate' } },
            count: { $sum: 1 },
          },
        },
        { $sort: { _id: 1 } },
      ]),
      Feedback.aggregate([
        { $match: { doctor: new mongoose.Types.ObjectId(doctorId) } },
        { $group: { _id: null, avgRating: { $avg: '$rating' }, count: { $sum: 1 } } },
      ]),
      this._getNoShowRate(doctorId, dateFilter),
    ]);

    return {
      statusBreakdown: statusBreakdown.map((s) => ({ status: s._id, count: s.count })),
      trend: trend.map((t) => ({ date: t._id, count: t.count })),
      averageRating: avgRatingData[0]?.avgRating || 0,
      totalReviews: avgRatingData[0]?.count || 0,
      noShowRate,
    };
  }

  async _getNoShowRate(doctorId, dateFilter) {
    const [total, noShows] = await Promise.all([
      Appointment.countDocuments({
        ...dateFilter,
        status: { $in: ['completed', 'no_show'] },
      }),
      Appointment.countDocuments({ ...dateFilter, status: 'no_show' }),
    ]);
    return total > 0 ? Math.round((noShows / total) * 1000) / 10 : 0; // percentage, 1 decimal
  }

  _buildDateFilter(startDate, endDate) {
    if (!startDate && !endDate) return {};
    const filter = {};
    if (startDate) filter.$gte = new Date(startDate);
    if (endDate) filter.$lte = new Date(endDate);
    return { appointmentDate: filter };
  }
}

module.exports = new AnalyticsService();