import axiosInstance from './axiosInstance';

const prescriptionApi = {
  issue: (payload) => axiosInstance.post('/prescriptions', payload),
};

export default prescriptionApi;