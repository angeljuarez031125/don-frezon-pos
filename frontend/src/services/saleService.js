import api from './api';

export const saleService = {
  async getAll(params = {}) {
    const res = await api.get('/sales', { params });
    return res.data.data;
  },

  async getById(id) {
    const res = await api.get(`/sales/${id}`);
    return res.data.data;
  },

  async create(saleData) {
    const res = await api.post('/sales', saleData);
    return res.data.data;
  },

  async cancel(id, motivo) {
    const res = await api.post(`/sales/${id}/cancel`, { motivo });
    return res.data.data;
  },
};

export default saleService;
