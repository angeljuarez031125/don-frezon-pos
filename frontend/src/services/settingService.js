import api from './api';

export const settingService = {
  async getAll() {
    const res = await api.get('/settings');
    return res.data.data;
  },

  async update(clave, valor) {
    const res = await api.put('/settings', { clave, valor });
    return res.data.data;
  },
};

export default settingService;
