const express = require('express');
const router = express.Router();
const {
  getFareEstimate, createOrder, getMyOrders, getOrder,
  getAvailableOrders, getDriverOrders, acceptOrder,
  updateOrderStatus, cancelOrder, rateOrder,
} = require('../controllers/orderController');
const { protect, authorize } = require('../middlewares/auth');
const { validateOrder } = require('../middlewares/validate');

router.post('/estimate', protect, getFareEstimate);
router.post('/', protect, authorize('customer'), validateOrder, createOrder);
router.get('/my-orders', protect, authorize('customer'), getMyOrders);
router.get('/available', protect, authorize('driver'), getAvailableOrders);
router.get('/driver/assigned', protect, authorize('driver'), getDriverOrders);
router.get('/:id', protect, getOrder);
router.put('/:id/accept', protect, authorize('driver'), acceptOrder);
router.put('/:id/status', protect, authorize('driver'), updateOrderStatus);
router.put('/:id/cancel', protect, authorize('customer'), cancelOrder);
router.post('/:id/rate', protect, authorize('customer'), rateOrder);

module.exports = router;
