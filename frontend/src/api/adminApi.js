import axiosInstance from './axiosInstance';

const adminApi = {
  listUsers: (params) => axiosInstance.get('/users', { params }),
  deactivateUser: (id) => axiosInstance.patch(`/users/${id}/deactivate`),
  reactivateUser: (id) => axiosInstance.patch(`/users/${id}/reactivate`),
  listPendingDoctors: () => axiosInstance.get('/doctors/admin/pending-verification'),
  verifyDoctor: (id) => axiosInstance.patch(`/doctors/admin/${id}/verify`),
  rejectDoctor: (id, reason) => axiosInstance.patch(`/doctors/admin/${id}/reject`, { reason }),
  getSystemConfig: () => axiosInstance.get('/admin/system-config'),
  updateSystemConfig: (payload) => axiosInstance.patch('/admin/system-config', payload),
};

export default adminApi;