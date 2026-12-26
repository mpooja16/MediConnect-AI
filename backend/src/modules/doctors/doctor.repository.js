const Doctor = require('./doctor.model');

class DoctorRepository {
  async findById(id) {
    return Doctor.findById(id).populate('department', 'name');
  }

  async search({ specialization, department, minRating, page = 1, limit = 20 }) {
    const query = { isVerified: true, isActive: true };
    if (specialization) query.specialization = { $regex: specialization, $options: 'i' };
    if (department) query.department = department;
    if (minRating) query.averageRating = { $gte: Number(minRating) };

    const skip = (page - 1) * limit;
    const [doctors, total] = await Promise.all([
      Doctor.find(query)
        .populate('department', 'name')
        .select('-verificationDocuments -licenseNumber') // don't leak sensitive verification docs publicly
        .sort('-averageRating')
        .skip(skip)
        .limit(limit),
      Doctor.countDocuments(query),
    ]);

    return { doctors, meta: { page: Number(page), limit: Number(limit), total, totalPages: Math.ceil(total / limit) } };
  }

  async updateProfile(id, updates) {
    return Doctor.findByIdAndUpdate(id, updates, { new: true, runValidators: true });
  }

  async updateWorkingHours(id, workingHours) {
    return Doctor.findByIdAndUpdate(id, { workingHours }, { new: true, runValidators: true });
  }

  async addBlockedDate(id, blockedDate) {
    return Doctor.findByIdAndUpdate(id, { $push: { blockedDates: blockedDate } }, { new: true });
  }

  // ── Admin ──
  async findPendingVerification() {
    return Doctor.find({ isVerified: false }).select('name email specialization licenseNumber verificationDocuments createdAt');
  }

  async verify(id) {
    return Doctor.findByIdAndUpdate(id, { isVerified: true }, { new: true });
  }

  async reject(id) {
    // A rejected doctor is deactivated entirely rather than left in limbo
    return Doctor.findByIdAndUpdate(id, { isVerified: false, isActive: false }, { new: true });
  }
}

module.exports = new DoctorRepository();
