import axiosInstance from './axiosInstance';

const aiApi = {
  chatWithAssistant: (message, conversationHistory) =>
    axiosInstance.post('/ai/health-assistant/chat', { message, conversationHistory }),
  getSlotRecommendation: (doctorId, date, reasonForVisit) =>
    axiosInstance.get('/ai/appointments/recommend-slot', { params: { doctorId, date, reasonForVisit } }),
  askFAQ: (question) => axiosInstance.post('/ai/faq', { question }),
};

export default aiApi;