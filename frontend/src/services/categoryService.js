import api from './api';

export const categoryService = {
  async getAll() {
    const res = await api.get('/categories');
    return res.data.data;
  },

  async getById(id) {
    const res = await api.get(`/categories/${id}`);
    return res.data.data;
  },

  async create(categoryData) {
    const res = await api.post('/categories', categoryData);
    return res.data;
  },

  async update(id, categoryData) {
    const res = await api.put(`/categories/${id}`, categoryData);
    return res.data;
  },

  async toggleActive(id) {
    const res = await api.patch(`/categories/${id}/toggle`);
    return res.data;
  }
};
