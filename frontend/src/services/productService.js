import api from './api';

export const productService = {
  async getAll(params = {}) {
    const res = await api.get('/products', { params });
    return res.data.data;
  },

  async getById(id) {
    const res = await api.get(`/products/${id}`);
    return res.data.data;
  },

  async create(productData) {
    const res = await api.post('/products', productData);
    return res.data;
  },

  async update(id, productData) {
    const res = await api.put(`/products/${id}`, productData);
    return res.data;
  },

  async toggleActive(id) {
    const res = await api.patch(`/products/${id}/toggle`);
    return res.data;
  }
};
