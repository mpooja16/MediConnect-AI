const EMR = require('./emr.model');

class EMRRepository {
  async create(data) {
    return EMR.create(data);
  }

  async findById(id) {
    return EMR.findById(id)
      .populate('patient', 'name email avatar dateOfBirth gender bloodGroup')
      .populate('doctor', 'name specialization avatar');
  }

  async findForPatient(patientId, { page = 1, limit = 20 }) {
    const skip = (page - 1) * limit;
    const [records, total] = await Promise.all([
      EMR.find({ patient: patientId })
        .populate('doctor', 'name specialization avatar')
        .sort('-visitDate')
        .skip(skip)
        .limit(limit),
      EMR.countDocuments({ patient: patientId }),
    ]);
    return { records, meta: { page: Number(page), limit: Number(limit), total, totalPages: Math.ceil(total / limit) } };
  }

  async findByDoctorForPatient(doctorId, patientId) {
    // Used to verify treatment relationship — has this doctor EVER created
    // an EMR entry for this patient (proxy for "has treated them")
    return EMR.exists({ doctor: doctorId, patient: patientId });
  }

  async addAttachment(emrId, attachment) {
    return EMR.findByIdAndUpdate(emrId, { $push: { attachments: attachment } }, { new: true });
  }

  async addLabReport(emrId, labReport) {
    return EMR.findByIdAndUpdate(emrId, { $push: { labReports: labReport } }, { new: true });
  }

  async update(id, updates) {
    return EMR.findByIdAndUpdate(id, updates, { new: true, runValidators: true });
  }
}

module.exports = new EMRRepository();