const express = require('express');
const router = express.Router();

const authRoutes = require('./authRoutes');
const userRoutes = require('./userRoutes');
const categoryRoutes = require('./categoryRoutes');
const supplyRoutes = require('./supplyRoutes');
const productRoutes = require('./productRoutes');
const recipeRoutes = require('./recipeRoutes');
const inventoryRoutes = require('./inventoryRoutes');
const supplierRoutes = require('./supplierRoutes');
const purchaseRoutes = require('./purchaseRoutes');
const saleRoutes = require('./saleRoutes');
const cashRegisterRoutes = require('./cashRegisterRoutes');
const customerRoutes = require('./customerRoutes');
const reportRoutes = require('./reportRoutes');
const configRoutes = require('./configRoutes');
const auditRoutes = require('./auditRoutes');

router.use('/auth', authRoutes);
router.use('/users', userRoutes);
router.use('/categories', categoryRoutes);
router.use('/supplies', supplyRoutes);
router.use('/products', productRoutes);
router.use('/recipes', recipeRoutes);
router.use('/inventory', inventoryRoutes);
router.use('/suppliers', supplierRoutes);
router.use('/purchases', purchaseRoutes);
router.use('/sales', saleRoutes);
router.use('/cash-registers', cashRegisterRoutes);
router.use('/customers', customerRoutes);
router.use('/reports', reportRoutes);
router.use('/settings', configRoutes);
router.use('/audit', auditRoutes);

// Health check
router.get('/health', (req, res) => {
  res.json({
    success: true,
    message: 'Don Frezón API funcionando correctamente',
    timestamp: new Date().toISOString(),
  });
});

module.exports = router;
