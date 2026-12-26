import axiosInstance from './axiosInstance';

const departmentApi = {
  list: (activeOnly) => axiosInstance.get('/departments', { params: { activeOnly } }),
  create: (payload) => axiosInstance.post('/departments', payload),
  update: (id, payload) => axiosInstance.patch(`/departments/${id}`, payload),
  deactivate: (id) => axiosInstance.delete(`/departments/${id}`),
};

export default departmentApi;