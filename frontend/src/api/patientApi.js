import axiosInstance from './axiosInstance';

const patientApi = {
  getMedicalProfile: () => axiosInstance.get('/patients/me/medical-profile'),
};

export default patientApi;