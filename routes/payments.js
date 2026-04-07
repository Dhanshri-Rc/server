const express = require('express');
const router = express.Router();
const { createPaymentOrder, verifyPayment, getPaymentHistory } = require('../controllers/paymentController');
const { protect, authorize } = require('../middlewares/auth');

router.post('/create-order', protect, authorize('customer'), createPaymentOrder);
router.post('/verify', protect, verifyPayment);
router.get('/history', protect, getPaymentHistory);

module.exports = router;
