const User = require('../models/User');
const Driver = require('../models/Driver');
const Order = require('../models/Order');
const { Payment } = require('../models/Vehicle');

/**
 * @desc    Get all users
 * @route   GET /api/admin/users
 * @access  Private (Admin)
 */
const getAllUsers = async (req, res, next) => {
  try {
    const { role, page = 1, limit = 20 } = req.query;
    const query = {};
    if (role) query.role = role;

    const users = await User.find(query)
      .sort({ createdAt: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit);

    const total = await User.countDocuments(query);
    res.json({ success: true, users, total });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get all drivers with details
 * @route   GET /api/admin/drivers
 * @access  Private (Admin)
 */
const getAllDrivers = async (req, res, next) => {
  try {
    const drivers = await Driver.find()
      .populate('user', 'name email phone isActive createdAt')
      .sort({ createdAt: -1 });

    res.json({ success: true, drivers });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get all orders
 * @route   GET /api/admin/orders
 * @access  Private (Admin)
 */
const getAllOrders = async (req, res, next) => {
  try {
    const { status, page = 1, limit = 20 } = req.query;
    const query = {};
    if (status) query.status = status;

    const orders = await Order.find(query)
      .populate('customer', 'name phone')
      .populate({ path: 'driver', populate: { path: 'user', select: 'name phone' } })
      .sort({ createdAt: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit);

    const total = await Order.countDocuments(query);
    res.json({ success: true, orders, total });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get analytics/dashboard data
 * @route   GET /api/admin/analytics
 * @access  Private (Admin)
 */
const getAnalytics = async (req, res, next) => {
  try {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const tomorrow = new Date(today);
    tomorrow.setDate(today.getDate() + 1);

    // Counts
    const [totalUsers, totalDrivers, totalOrders, activeOrders] = await Promise.all([
      User.countDocuments({ role: 'customer' }),
      Driver.countDocuments(),
      Order.countDocuments(),
      Order.countDocuments({ status: { $in: ['pending', 'accepted', 'picked'] } }),
    ]);

    // Today's stats
    const todaysOrders = await Order.find({ createdAt: { $gte: today, $lt: tomorrow } });
    const todaysRevenue = todaysOrders
      .filter(o => o.status === 'delivered')
      .reduce((sum, o) => sum + o.fare.total, 0);

    // Last 7 days daily orders
    const last7Days = [];
    for (let i = 6; i >= 0; i--) {
      const dayStart = new Date(today);
      dayStart.setDate(today.getDate() - i);
      const dayEnd = new Date(dayStart);
      dayEnd.setDate(dayStart.getDate() + 1);

      const dayOrders = await Order.find({ createdAt: { $gte: dayStart, $lt: dayEnd } });
      const dayRevenue = dayOrders.filter(o => o.status === 'delivered').reduce((s, o) => s + o.fare.total, 0);

      last7Days.push({
        date: dayStart.toLocaleDateString('en-IN', { weekday: 'short', month: 'short', day: 'numeric' }),
        orders: dayOrders.length,
        revenue: dayRevenue,
        delivered: dayOrders.filter(o => o.status === 'delivered').length,
        cancelled: dayOrders.filter(o => o.status === 'cancelled').length,
      });
    }

    // Orders by vehicle type
    const ordersByVehicle = await Order.aggregate([
      { $group: { _id: '$vehicleType', count: { $sum: 1 }, revenue: { $sum: '$fare.total' } } },
    ]);

    // Online drivers
    const onlineDrivers = await Driver.countDocuments({ isOnline: true });

    res.json({
      success: true,
      analytics: {
        summary: { totalUsers, totalDrivers, totalOrders, activeOrders, onlineDrivers },
        today: { orders: todaysOrders.length, revenue: todaysRevenue },
        last7Days,
        ordersByVehicle,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Toggle user active status
 * @route   PUT /api/admin/users/:id/toggle
 * @access  Private (Admin)
 */
const toggleUserStatus = async (req, res, next) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) return res.status(404).json({ success: false, message: 'User not found' });

    user.isActive = !user.isActive;
    await user.save();

    res.json({ success: true, message: `User ${user.isActive ? 'activated' : 'deactivated'}`, user });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Verify driver
 * @route   PUT /api/admin/drivers/:id/verify
 * @access  Private (Admin)
 */
const verifyDriver = async (req, res, next) => {
  try {
    const driver = await Driver.findByIdAndUpdate(
      req.params.id,
      { isVerified: true },
      { new: true }
    ).populate('user', 'name email');

    if (!driver) return res.status(404).json({ success: false, message: 'Driver not found' });

    res.json({ success: true, message: 'Driver verified', driver });
  } catch (error) {
    next(error);
  }
};

module.exports = { getAllUsers, getAllDrivers, getAllOrders, getAnalytics, toggleUserStatus, verifyDriver };
