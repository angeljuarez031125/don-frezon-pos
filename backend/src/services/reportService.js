const reportModel = require('../models/reportModel');

const reportService = {
  async getDashboardStats() {
    return reportModel.getDashboardStats();
  },

  async getSalesReport(filters) {
    return reportModel.getSalesReport(filters);
  }
};

module.exports = reportService;
