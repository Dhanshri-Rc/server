const express = require('express');
const router = express.Router();
const { getAllUsers, getAllDrivers, getAllOrders, getAnalytics, toggleUserStatus, verifyDriver } = require('../controllers/adminController');
const { protect, authorize } = require('../middlewares/auth');

router.use(protect, authorize('admin'));

router.get('/users', getAllUsers);
router.put('/users/:id/toggle', toggleUserStatus);
router.get('/drivers', getAllDrivers);
router.put('/drivers/:id/verify', verifyDriver);
router.get('/orders', getAllOrders);
router.get('/analytics', getAnalytics);

module.exports = router;
