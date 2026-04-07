const Order = require('../models/Order');
const Driver = require('../models/Driver');
const { calculateFare, calculateDistance, estimateDeliveryTime } = require('../utils/fareCalculator');

/**
 * @desc    Get fare estimate
 * @route   POST /api/orders/estimate
 * @access  Private (Customer)
 */
const getFareEstimate = async (req, res, next) => {
  try {
    const { pickup, dropoff, vehicleType } = req.body;

    const distance = calculateDistance(pickup.lat, pickup.lng, dropoff.lat, dropoff.lng);
    const fare = calculateFare(distance, vehicleType);
    const estimatedTime = estimateDeliveryTime(distance, vehicleType);

    res.json({
      success: true,
      estimate: {
        distance: Math.round(distance * 10) / 10,
        fare,
        estimatedTime,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Place a new order
 * @route   POST /api/orders
 * @access  Private (Customer)
 */
const createOrder = async (req, res, next) => {
  try {
    const { vehicleType, pickup, dropoff, distance, packageDetails, paymentMethod, notes } = req.body;

    const fare = calculateFare(distance, vehicleType);
    const estimatedTime = estimateDeliveryTime(distance, vehicleType);

    const order = await Order.create({
      customer: req.user._id,
      vehicleType,
      pickup,
      dropoff,
      distance,
      estimatedTime,
      fare,
      packageDetails,
      payment: { method: paymentMethod || 'online', status: 'pending' },
      notes,
      statusHistory: [{ status: 'pending', note: 'Order placed by customer' }],
    });
console.log("ESTIMATE BODY:", req.body);
    // Notify all online drivers via Socket.IO
    const populatedOrder = await order.populate('customer', 'name phone');
    req.io.emit('new:order_available', { order: populatedOrder });

    res.status(201).json({ success: true, order: populatedOrder });
  } catch (error) {
    next(error);
  }
};
// console.log("USER:", req.user);
// console.log("BODY:", req.body);
/**
 * @desc    Get customer's orders
 * @route   GET /api/orders/my-orders
 * @access  Private (Customer)
 */
const getMyOrders = async (req, res, next) => {
  try {
    const { status, page = 1, limit = 10 } = req.query;
    const query = { customer: req.user._id };
    if (status) query.status = status;

    const orders = await Order.find(query)
      .populate('driver', 'vehicleType vehicleNumber')
      .populate({ path: 'driver', populate: { path: 'user', select: 'name phone' } })
      .sort({ createdAt: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit);

    const total = await Order.countDocuments(query);

    res.json({ success: true, orders, total, page: parseInt(page), pages: Math.ceil(total / limit) });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get single order
 * @route   GET /api/orders/:id
 * @access  Private
 */
const getOrder = async (req, res, next) => {
  try {
    const order = await Order.findById(req.params.id)
      .populate('customer', 'name phone email')
      .populate({ path: 'driver', populate: { path: 'user', select: 'name phone' } });

    if (!order) {
      return res.status(404).json({ success: false, message: 'Order not found' });
    }

    // Check access
    const isCustomer = order.customer._id.toString() === req.user._id.toString();
    const isDriver = order.driver && order.driver.user && order.driver.user._id.toString() === req.user._id.toString();
    const isAdmin = req.user.role === 'admin';

    if (!isCustomer && !isDriver && !isAdmin) {
      return res.status(403).json({ success: false, message: 'Not authorized' });
    }

    res.json({ success: true, order });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Driver - Get available orders
 * @route   GET /api/orders/available
 * @access  Private (Driver)
 */
const getAvailableOrders = async (req, res, next) => {
  try {
    const driver = await Driver.findOne({ user: req.user._id });
    if (!driver) return res.status(404).json({ success: false, message: 'Driver profile not found' });

    const orders = await Order.find({
      status: 'pending',
      vehicleType: driver.vehicleType,
      driver: null,
    })
      .populate('customer', 'name phone')
      .sort({ createdAt: -1 });

    res.json({ success: true, orders });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Driver - Get assigned orders
 * @route   GET /api/orders/driver/assigned
 * @access  Private (Driver)
 */
const getDriverOrders = async (req, res, next) => {
  try {
    const driver = await Driver.findOne({ user: req.user._id });
    if (!driver) return res.status(404).json({ success: false, message: 'Driver profile not found' });

    const { status } = req.query;
    const query = { driver: driver._id };
    if (status) query.status = status;

    const orders = await Order.find(query)
      .populate('customer', 'name phone')
      .sort({ createdAt: -1 });

    res.json({ success: true, orders });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Driver - Accept order
 * @route   PUT /api/orders/:id/accept
 * @access  Private (Driver)
 */
const acceptOrder = async (req, res, next) => {
  try {
    const driver = await Driver.findOne({ user: req.user._id });
    if (!driver) return res.status(404).json({ success: false, message: 'Driver profile not found' });

    const order = await Order.findById(req.params.id);
    if (!order) return res.status(404).json({ success: false, message: 'Order not found' });
    if (order.status !== 'pending') return res.status(400).json({ success: false, message: 'Order no longer available' });

    order.driver = driver._id;
    order.status = 'accepted';
    order.statusHistory.push({ status: 'accepted', note: 'Driver accepted the order' });
    await order.save();

    const populated = await order.populate([
      { path: 'customer', select: 'name phone' },
      { path: 'driver', populate: { path: 'user', select: 'name phone' } },
    ]);

    // Notify customer
    req.io.to(`user:${order.customer._id}`).emit('order:driver_assigned', {
      orderId: order._id,
      driverId: driver._id,
      message: 'Driver accepted your order',
    });

    req.io.to(`order:${order._id}`).emit('order:status_changed', { orderId: order._id, status: 'accepted' });

    res.json({ success: true, order: populated });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Update order status (Driver)
 * @route   PUT /api/orders/:id/status
 * @access  Private (Driver)
 */
const updateOrderStatus = async (req, res, next) => {
  try {
    const { status, note } = req.body;
    const validTransitions = { accepted: 'picked', picked: 'delivered' };

    const driver = await Driver.findOne({ user: req.user._id });
    const order = await Order.findById(req.params.id);

    if (!order) return res.status(404).json({ success: false, message: 'Order not found' });
    if (order.driver.toString() !== driver._id.toString()) {
      return res.status(403).json({ success: false, message: 'Not your order' });
    }

    if (validTransitions[order.status] !== status) {
      return res.status(400).json({ success: false, message: `Cannot transition from ${order.status} to ${status}` });
    }

    order.status = status;
    order.statusHistory.push({ status, note: note || `Status updated to ${status}` });

    // Update driver earnings on delivery
    if (status === 'delivered') {
      order.payment.status = order.payment.method === 'cash' ? 'paid' : order.payment.status;
      driver.totalDeliveries += 1;
      driver.earnings.total += order.fare.total;
      driver.earnings.today += order.fare.total;
      driver.earnings.thisWeek += order.fare.total;
      driver.earnings.thisMonth += order.fare.total;
      await driver.save();
    }

    await order.save();

    // Notify customer
    req.io.to(`user:${order.customer}`).emit('order:status_changed', { orderId: order._id, status });
    req.io.to(`order:${order._id}`).emit('order:status_changed', { orderId: order._id, status });

    res.json({ success: true, order });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Cancel order
 * @route   PUT /api/orders/:id/cancel
 * @access  Private (Customer)
 */
const cancelOrder = async (req, res, next) => {
  try {
    const order = await Order.findById(req.params.id);
    if (!order) return res.status(404).json({ success: false, message: 'Order not found' });

    if (order.customer.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: 'Not authorized' });
    }

    if (['picked', 'delivered'].includes(order.status)) {
      return res.status(400).json({ success: false, message: 'Cannot cancel order in this state' });
    }

    order.status = 'cancelled';
    order.cancellationReason = req.body.reason || 'Cancelled by customer';
    order.statusHistory.push({ status: 'cancelled', note: order.cancellationReason });
    await order.save();

    // Notify driver if assigned
    if (order.driver) {
      req.io.to(`driver:${order.driver}`).emit('order:cancelled', { orderId: order._id });
    }

    res.json({ success: true, order });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Rate order
 * @route   POST /api/orders/:id/rate
 * @access  Private (Customer)
 */
const rateOrder = async (req, res, next) => {
  try {
    const { score, review } = req.body;
    const order = await Order.findById(req.params.id);

    if (!order) return res.status(404).json({ success: false, message: 'Order not found' });
    if (order.customer.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: 'Not authorized' });
    }
    if (order.status !== 'delivered') {
      return res.status(400).json({ success: false, message: 'Can only rate delivered orders' });
    }
    if (order.rating && order.rating.score) {
      return res.status(400).json({ success: false, message: 'Order already rated' });
    }

    order.rating = { score, review, ratedAt: new Date() };
    await order.save();

    // Update driver rating
    if (order.driver) {
      const driver = await Driver.findById(order.driver);
      const newCount = driver.rating.count + 1;
      const newAverage = (driver.rating.average * driver.rating.count + score) / newCount;
      driver.rating = { average: Math.round(newAverage * 10) / 10, count: newCount };
      await driver.save();
    }

    res.json({ success: true, message: 'Rating submitted', order });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getFareEstimate, createOrder, getMyOrders, getOrder,
  getAvailableOrders, getDriverOrders, acceptOrder,
  updateOrderStatus, cancelOrder, rateOrder,
};
