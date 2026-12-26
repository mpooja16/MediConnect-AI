const Department = require('./department.model');
const Doctor = require('../doctors/doctor.model');

class DepartmentRepository {
  async create(data) {
    return Department.create(data);
  }

  async findAll(activeOnly = true) {
    const query = activeOnly ? { isActive: true } : {};
    return Department.find(query).populate('headDoctor', 'name specialization').sort('name');
  }

  async findById(id) {
    return Department.findById(id).populate('headDoctor', 'name specialization');
  }

  async update(id, updates) {
    return Department.findByIdAndUpdate(id, updates, { new: true, runValidators: true });
  }

  async deactivate(id) {
    return Department.findByIdAndUpdate(id, { isActive: false }, { new: true });
  }

  async getDoctorCount(departmentId) {
    return Doctor.countDocuments({ department: departmentId, isVerified: true, isActive: true });
  }
}

module.exports = new DepartmentRepository();