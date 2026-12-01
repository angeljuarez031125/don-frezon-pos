import api from './api';

export const inventoryService = {
  async getMovements(params = {}) {
    const res = await api.get('/inventory/movements', { params });
    return res.data.data;
  },

  async adjustStock(data) {
    const res = await api.post('/inventory/adjust', data);
    return res.data.data;
  },
};

export default inventoryService;
