import api from './api';

export const reportService = {
  async getDashboard() {
    const res = await api.get('/reports/dashboard');
    return res.data.data;
  },

  async getSalesReport(params = {}) {
    const res = await api.get('/reports/sales', { params });
    return res.data.data;
  },
};

export default reportService;
