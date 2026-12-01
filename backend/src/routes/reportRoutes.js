const express = require('express');
const router = express.Router();
const reportController = require('../controllers/reportController');
const { authenticateToken, requireRole } = require('../middleware/auth');

router.use(authenticateToken);

// Dashboard stats: accessible by ADMIN and ENCARGADO
router.get(
  '/dashboard',
  requireRole('ADMIN', 'ENCARGADO'),
  reportController.getDashboard
);

// Sales report: accessible by ADMIN and ENCARGADO
router.get(
  '/sales',
  requireRole('ADMIN', 'ENCARGADO'),
  reportController.getSalesReport
);

module.exports = router;
