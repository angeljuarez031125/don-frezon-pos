import api from './api';

export const supplyService = {
  async getAll(params = {}) {
    const res = await api.get('/supplies', { params });
    return res.data.data;
  },

  async getById(id) {
    const res = await api.get(`/supplies/${id}`);
    return res.data.data;
  },

  async create(supplyData) {
    const res = await api.post('/supplies', supplyData);
    return res.data;
  },

  async update(id, supplyData) {
    const res = await api.put(`/supplies/${id}`, supplyData);
    return res.data;
  },

  async toggleActive(id) {
    const res = await api.patch(`/supplies/${id}/toggle`);
    return res.data;
  }
};
