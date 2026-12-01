import api from './api';

export const purchaseService = {
  async getAll(params = {}) {
    const res = await api.get('/purchases', { params });
    return res.data.data;
  },

  async getById(id) {
    const res = await api.get(`/purchases/${id}`);
    return res.data.data;
  },

  async create(data) {
    const res = await api.post('/purchases', data);
    return res.data.data;
  },
};

export default purchaseService;
