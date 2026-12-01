import api from './api';

export const auditService = {
  async getLog(params = {}) {
    const res = await api.get('/audit', { params });
    return res.data.data;
  },
};

export default auditService;
