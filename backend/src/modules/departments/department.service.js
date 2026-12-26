const AppError = require('../../utils/AppError');
const departmentRepository = require('./department.repository');
const Doctor = require('../doctors/doctor.model');

class DepartmentService {
  async create(data) {
    if (data.headDoctor) {
      const doctor = await Doctor.findById(data.headDoctor);
      if (!doctor) throw new AppError('Specified head doctor not found', 404, 'DOCTOR_NOT_FOUND');
    }
    return departmentRepository.create(data);
  }

  async list(activeOnly = true) {
    const departments = await departmentRepository.findAll(activeOnly);
    // Enrich with live doctor counts — computed, not stored, to avoid drift
    return Promise.all(
      departments.map(async (dept) => ({
        ...dept.toObject(),
        doctorCount: await departmentRepository.getDoctorCount(dept._id),
      }))
    );
  }

  async getById(id) {
    const department = await departmentRepository.findById(id);
    if (!department) throw new AppError('Department not found', 404, 'DEPARTMENT_NOT_FOUND');
    return department;
  }

  async update(id, updates) {
    const department = await departmentRepository.update(id, updates);
    if (!department) throw new AppError('Department not found', 404, 'DEPARTMENT_NOT_FOUND');
    return department;
  }

  async deactivate(id) {
    const activeDoctorCount = await departmentRepository.getDoctorCount(id);
    if (activeDoctorCount > 0) {
      throw new AppError(
        `Cannot deactivate a department with ${activeDoctorCount} active doctor(s) still assigned. Reassign them first.`,
        400,
        'DEPARTMENT_HAS_ACTIVE_DOCTORS'
      );
    }
    return departmentRepository.deactivate(id);
  }
}

module.exports = new DepartmentService();