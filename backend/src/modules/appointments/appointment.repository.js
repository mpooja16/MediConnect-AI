const Appointment = require('./appointment.model');

class AppointmentRepository {
  async create(data) {
    return Appointment.create(data);
  }

  async findById(id) {
    return Appointment.findById(id)
      .populate('patient', 'name email phone avatar')
      .populate('doctor', 'name specialization avatar consultationFee')
      .populate('department', 'name');
  }

  async findByDoctorAndDateRange(doctorId, startDate, endDate, activeOnly = true) {
    const query = {
      doctor: doctorId,
      appointmentDate: { $gte: startDate, $lte: endDate },
    };
    if (activeOnly) query.status = { $in: ['pending', 'confirmed', 'in_progress'] };
    return Appointment.find(query).select('appointmentDate startTime endTime status');
  }

  async findForPatient(patientId, { status, page = 1, limit = 20 }) {
    const query = { patient: patientId };
    if (status) query.status = status;

    const skip = (page - 1) * limit;
    const [appointments, total] = await Promise.all([
      Appointment.find(query)
        .populate('doctor', 'name specialization avatar')
        .populate('department', 'name')
        .sort('-appointmentDate')
        .skip(skip)
        .limit(limit),
      Appointment.countDocuments(query),
    ]);
    return { appointments, meta: { page: Number(page), limit: Number(limit), total, totalPages: Math.ceil(total / limit) } };
  }

  async findForDoctor(doctorId, { status, date, page = 1, limit = 20 }) {
    const query = { doctor: doctorId };
    if (status) query.status = status;
    if (date) {
      const dayStart = new Date(date);
      dayStart.setHours(0, 0, 0, 0);
      const dayEnd = new Date(date);
      dayEnd.setHours(23, 59, 59, 999);
      query.appointmentDate = { $gte: dayStart, $lte: dayEnd };
    }

    const skip = (page - 1) * limit;
    const [appointments, total] = await Promise.all([
      Appointment.find(query)
        .populate('patient', 'name avatar')
        .sort('appointmentDate startTime')
        .skip(skip)
        .limit(limit),
      Appointment.countDocuments(query),
    ]);
    return { appointments, meta: { page: Number(page), limit: Number(limit), total, totalPages: Math.ceil(total / limit) } };
  }

  async updateStatus(id, status, extra = {}) {
    return Appointment.findByIdAndUpdate(id, { status, ...extra }, { new: true });
  }

  async countUpcomingForPatientWithDoctor(patientId, doctorId) {
    return Appointment.countDocuments({
      patient: patientId,
      doctor: doctorId,
      status: { $in: ['pending', 'confirmed'] },
      appointmentDate: { $gte: new Date() },
    });
  }
}

module.exports = new AppointmentRepository();
