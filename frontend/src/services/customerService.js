import api from './api';

export const customerService = {
  async getAll(params = {}) {
    const res = await api.get('/customers', { params });
    return res.data.data;
  },

  async getById(id) {
    const res = await api.get(`/customers/${id}`);
    return res.data.data;
  },

  async create(data) {
    const res = await api.post('/customers', data);
    return res.data.data;
  },

  async update(id, data) {
    const res = await api.put(`/customers/${id}`, data);
    return res.data.data;
  },

  async delete(id) {
    const res = await api.delete(`/customers/${id}`);
    return res.data;
  },
};

export default customerService;
