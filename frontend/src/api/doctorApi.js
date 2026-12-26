import axiosInstance from './axiosInstance';

const doctorApi = {
  search: (params) => axiosInstance.get('/doctors', { params }),
  getById: (id) => axiosInstance.get(`/doctors/${id}`),
};

export default doctorApi;