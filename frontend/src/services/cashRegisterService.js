import api from './api';

export const cashRegisterService = {
  async getActive() {
    const res = await api.get('/cash-registers/active');
    return res.data.data;
  },

  async getById(id) {
    const res = await api.get(`/cash-registers/${id}`);
    return res.data.data;
  },

  async getSummary(id) {
    const res = await api.get(`/cash-registers/${id}/summary`);
    return res.data.data;
  },

  async open(data) {
    const res = await api.post('/cash-registers/open', data);
    return res.data.data;
  },

  async addMovement(id, data) {
    const res = await api.post(`/cash-registers/${id}/movements`, data);
    return res.data.data;
  },

  async close(id, data) {
    const res = await api.post(`/cash-registers/${id}/close`, data);
    return res.data.data;
  },

  async getHistory(params = {}) {
    const res = await api.get('/cash-registers/history', { params });
    return res.data.data;
  },
};

export default cashRegisterService;
