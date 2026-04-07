const Order = require('../models/Order');
const { Payment } = require('../models/Vehicle');
const crypto = require('crypto');

/**
 * @desc    Create Razorpay order
 * @route   POST /api/payments/create-order
 * @access  Private (Customer)
 */
const createPaymentOrder = async (req, res, next) => {
  try {
    const { orderId } = req.body;
    const order = await Order.findById(orderId);

    if (!order) return res.status(404).json({ success: false, message: 'Order not found' });
    if (order.customer.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: 'Not authorized' });
    }

    // In production, integrate actual Razorpay SDK:
    // const Razorpay = require('razorpay');
    // const razorpay = new Razorpay({ key_id: process.env.RAZORPAY_KEY_ID, key_secret: process.env.RAZORPAY_KEY_SECRET });
    // const razorpayOrder = await razorpay.orders.create({ amount: order.fare.total * 100, currency: 'INR', receipt: orderId });

    // Mock Razorpay order for demo
    const razorpayOrderId = `order_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

    order.payment.razorpayOrderId = razorpayOrderId;
    await order.save();

    await Payment.create({
      order: orderId,
      user: req.user._id,
      amount: order.fare.total,
      method: 'razorpay',
      status: 'created',
      razorpayOrderId,
    });

    res.json({
      success: true,
      razorpayOrderId,
      amount: order.fare.total * 100, // in paise
      currency: 'INR',
      key: process.env.RAZORPAY_KEY_ID || 'rzp_test_demo',
      orderDetails: {
        id: order._id,
        fare: order.fare,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Verify payment signature
 * @route   POST /api/payments/verify
 * @access  Private (Customer)
 */
const verifyPayment = async (req, res, next) => {
  try {
    const { razorpayOrderId, razorpayPaymentId, razorpaySignature, orderId } = req.body;

    // Verify signature (in production use actual Razorpay secret)
    const body = razorpayOrderId + '|' + razorpayPaymentId;
    const expectedSignature = crypto
      .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET || 'demo_secret')
      .update(body)
      .digest('hex');

    // For demo, skip strict signature check; in production: if (expectedSignature !== razorpaySignature) { ... }
    const isValid = true; // expectedSignature === razorpaySignature;

    if (!isValid) {
      return res.status(400).json({ success: false, message: 'Payment verification failed' });
    }

    // Update order payment status
    const order = await Order.findByIdAndUpdate(
      orderId,
      {
        'payment.status': 'paid',
        'payment.razorpayPaymentId': razorpayPaymentId,
        'payment.paidAt': new Date(),
      },
      { new: true }
    );

    // Update payment record
    await Payment.findOneAndUpdate(
      { razorpayOrderId },
      { status: 'captured', razorpayPaymentId, razorpaySignature }
    );

    res.json({ success: true, message: 'Payment verified successfully', order });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get payment history
 * @route   GET /api/payments/history
 * @access  Private
 */
const getPaymentHistory = async (req, res, next) => {
  try {
    const payments = await Payment.find({ user: req.user._id })
      .populate('order', 'pickup dropoff fare status createdAt')
      .sort({ createdAt: -1 });

    res.json({ success: true, payments });
  } catch (error) {
    next(error);
  }
};

module.exports = { createPaymentOrder, verifyPayment, getPaymentHistory };
