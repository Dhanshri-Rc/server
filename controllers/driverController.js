const Driver = require('../models/Driver');
const Order = require('../models/Order');

/**
 * @desc    Get driver profile
 * @route   GET /api/drivers/profile
 * @access  Private (Driver)
 */
const getDriverProfile = async (req, res, next) => {
  try {
    const driver = await Driver.findOne({ user: req.user._id }).populate('user', 'name email phone profileImage');
    if (!driver) return res.status(404).json({ success: false, message: 'Driver profile not found' });
    res.json({ success: true, driver });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Update driver availability
 * @route   PUT /api/drivers/availability
 * @access  Private (Driver)
 */
const toggleAvailability = async (req, res, next) => {
  try {
    const { isOnline } = req.body;
    const driver = await Driver.findOneAndUpdate(
      { user: req.user._id },
      { isOnline },
      { new: true }
    );

    if (!driver) return res.status(404).json({ success: false, message: 'Driver not found' });

    // Emit availability change
    req.io.emit('driver:availability_changed', { driverId: driver._id, isOnline });

    res.json({ success: true, driver });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Update driver location
 * @route   PUT /api/drivers/location
 * @access  Private (Driver)
 */
const updateLocation = async (req, res, next) => {
  try {
    const { lat, lng, orderId } = req.body;
    const driver = await Driver.findOneAndUpdate(
      { user: req.user._id },
      { currentLocation: { lat, lng, updatedAt: new Date() } },
      { new: true }
    );

    if (!driver) return res.status(404).json({ success: false, message: 'Driver not found' });

    // Emit location to order room if on a job
    if (orderId) {
      req.io.to(`order:${orderId}`).emit('driver:location', { driverId: driver._id, lat, lng, timestamp: new Date() });
    }

    res.json({ success: true, message: 'Location updated' });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get driver earnings
 * @route   GET /api/drivers/earnings
 * @access  Private (Driver)
 */
const getEarnings = async (req, res, next) => {
  try {
    const driver = await Driver.findOne({ user: req.user._id });
    if (!driver) return res.status(404).json({ success: false, message: 'Driver not found' });

    // Get today's deliveries
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const todaysOrders = await Order.find({
      driver: driver._id,
      status: 'delivered',
      createdAt: { $gte: today },
    });

    const weekStart = new Date(today);
    weekStart.setDate(today.getDate() - today.getDay());

    const weekOrders = await Order.find({
      driver: driver._id,
      status: 'delivered',
      createdAt: { $gte: weekStart },
    });

    const monthStart = new Date(today.getFullYear(), today.getMonth(), 1);
    const monthOrders = await Order.find({
      driver: driver._id,
      status: 'delivered',
      createdAt: { $gte: monthStart },
    });

    const sumFare = (orders) => orders.reduce((sum, o) => sum + o.fare.total, 0);

    res.json({
      success: true,
      earnings: {
        today: sumFare(todaysOrders),
        thisWeek: sumFare(weekOrders),
        thisMonth: sumFare(monthOrders),
        total: driver.earnings.total,
        todayDeliveries: todaysOrders.length,
        weekDeliveries: weekOrders.length,
        monthDeliveries: monthOrders.length,
        totalDeliveries: driver.totalDeliveries,
        rating: driver.rating,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Update driver profile
 * @route   PUT /api/drivers/profile
 * @access  Private (Driver)
 */
const updateDriverProfile = async (req, res, next) => {
  try {
    const { vehicleNumber, vehicleModel, bankDetails } = req.body;
    const driver = await Driver.findOneAndUpdate(
      { user: req.user._id },
      { vehicleNumber, vehicleModel, bankDetails },
      { new: true }
    ).populate('user', 'name email phone');

    res.json({ success: true, driver });
  } catch (error) {
    next(error);
  }
};

module.exports = { getDriverProfile, toggleAvailability, updateLocation, getEarnings, updateDriverProfile };
