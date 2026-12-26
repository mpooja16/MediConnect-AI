import axiosInstance from './axiosInstance';

const analyticsApi = {
  getDoctorDashboard: (params) => axiosInstance.get('/analytics/doctor-dashboard/me', { params }),
  getHospitalDashboard: (params) => axiosInstance.get('/analytics/hospital-dashboard', { params }),
};

export default analyticsApi;