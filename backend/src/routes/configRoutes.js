const express = require('express');
const router = express.Router();
const configController = require('../controllers/configController');
const { authenticateToken, requireRole } = require('../middleware/auth');

router.use(authenticateToken);

router.get('/', requireRole('ADMIN'), configController.getAll);
router.put('/', requireRole('ADMIN'), configController.update);

module.exports = router;
