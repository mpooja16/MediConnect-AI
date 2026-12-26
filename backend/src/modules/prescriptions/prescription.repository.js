const Prescription = require('./prescription.model');

class PrescriptionRepository {
  async create(data) {
    return Prescription.create(data);
  }

  async findById(id) {
    return Prescription.findById(id)
      .populate('patient', 'name email dateOfBirth')
      .populate('doctor', 'name specialization licenseNumber');
  }

  async findForPatient(patientId, { status, page = 1, limit = 20 }) {
    const query = { patient: patientId };
    if (status) query.status = status;

    const skip = (page - 1) * limit;
    const [prescriptions, total] = await Promise.all([
      Prescription.find(query)
        .populate('doctor', 'name specialization')
        .sort('-issuedDate')
        .skip(skip)
        .limit(limit),
      Prescription.countDocuments(query),
    ]);
    return { prescriptions, meta: { page: Number(page), limit: Number(limit), total, totalPages: Math.ceil(total / limit) } };
  }

  async updatePdfUrl(id, pdfUrl) {
    return Prescription.findByIdAndUpdate(id, { pdfUrl }, { new: true });
  }

  async updateStatus(id, status) {
    return Prescription.findByIdAndUpdate(id, { status }, { new: true });
  }
}

module.exports = new PrescriptionRepository();