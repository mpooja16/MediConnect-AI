import axiosInstance from './axiosInstance';

const emrApi = {
  getMyHistory: (params) => axiosInstance.get('/emr/me', { params }),
  getPrescriptions: (params) => axiosInstance.get('/prescriptions/me', { params }),
  // Doctor-facing additions:
  getPatientHistory: (patientId, params) => axiosInstance.get(`/emr/patient/${patientId}`, { params }),
  createEntry: (payload) => axiosInstance.post('/emr', payload),
  updateClinicalNotes: (emrId, clinicalNotes) => axiosInstance.patch(`/emr/${emrId}/clinical-notes`, { clinicalNotes }),
  uploadLabReport: (emrId, formData) =>
    axiosInstance.post(`/emr/${emrId}/lab-reports`, formData, { headers: { 'Content-Type': 'multipart/form-data' } }),
};

export default emrApi;