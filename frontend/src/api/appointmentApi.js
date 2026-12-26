import axiosInstance from './axiosInstance';

const appointmentApi = {
  getAvailableSlots: (doctorId, date) =>
    axiosInstance.get('/appointments/available-slots', { params: { doctorId, date } }),
  book: (payload) => axiosInstance.post('/appointments', payload),
  getMyAppointments: (params) => axiosInstance.get('/appointments/patient/me', { params }),
  cancel: (id, reason) => axiosInstance.patch(`/appointments/${id}/cancel`, { reason }),
};

export default appointmentApi;