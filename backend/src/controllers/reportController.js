const reportService = require('../services/reportService');

const reportController = {
  async getDashboard(req, res, next) {
    try {
      const stats = await reportService.getDashboardStats();
      res.json({
        success: true,
        data: stats,
      });
    } catch (error) {
      next(error);
    }
  },

  async getSalesReport(req, res, next) {
    try {
      const { startDate, endDate } = req.query;
      const report = await reportService.getSalesReport({ startDate, endDate });
      res.json({
        success: true,
        data: report,
      });
    } catch (error) {
      next(error);
    }
  }
};

module.exports = reportController;
