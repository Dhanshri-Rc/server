const User = require('../models/User');
const Driver = require('../models/Driver');
const { sendTokenResponse } = require('../utils/jwt');

/**
 * @desc    Register user (customer or driver)
 * @route   POST /api/auth/register
 * @access  Public
 */
const register = async (req, res, next) => {
  try {
    const { name, email, phone, password, role, licenseNumber, vehicleType, vehicleNumber, vehicleModel } = req.body;

    // Check if user already exists
    const existing = await User.findOne({ email });
    if (existing) {
      return res.status(400).json({ success: false, message: 'Email already registered' });
    }

    // Create user
    const user = await User.create({ name, email, phone, password, role });

    let driverProfile = null;

    // If registering as driver, create driver profile
    // if (role === 'driver') {
    //   if (!licenseNumber || !vehicleType) {
    //     await User.findByIdAndDelete(user._id);
    //     return res.status(400).json({ success: false, message: 'License number and vehicle type are required for drivers' });
    //   }

    //   driverProfile = await Driver.create({
    //     user: user._id,
    //     licenseNumber,
    //     vehicleType,
    //     vehicleNumber: vehicleNumber || '',
    //     vehicleModel: vehicleModel || '',
    //   });
    // }
    if (role === 'driver') {
  if (!licenseNumber || !vehicleType || !vehicleNumber || !vehicleModel) {
    await User.findByIdAndDelete(user._id);

    return res.status(400).json({
      success: false,
      message: 'All driver details are required'
    });
  }

  driverProfile = await Driver.create({
    user: user._id,
    licenseNumber,
    vehicleType,
    vehicleNumber,
    vehicleModel,
  });
}

    sendTokenResponse(user, 201, res, { driverProfile });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Login user
 * @route   POST /api/auth/login
 * @access  Public
 */
const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    // Find user and include password
    const user = await User.findOne({ email }).select('+password');
    if (!user) {
      return res.status(401).json({ success: false, message: 'Invalid credentials' });
    }

    // Check password
    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      return res.status(401).json({ success: false, message: 'Invalid credentials' });
    }

    // Get driver profile if driver
    let driverProfile = null;
    if (user.role === 'driver') {
      driverProfile = await Driver.findOne({ user: user._id });
    }

    sendTokenResponse(user, 200, res, { driverProfile });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get current logged in user
 * @route   GET /api/auth/me
 * @access  Private
 */
const getMe = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id);
    let driverProfile = null;

    if (user.role === 'driver') {
      driverProfile = await Driver.findOne({ user: user._id });
    }

    res.json({ success: true, user, driverProfile });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Update profile
 * @route   PUT /api/auth/profile
 * @access  Private
 */
const updateProfile = async (req, res, next) => {
  try {
    const { name, phone, profileImage } = req.body;
    const user = await User.findByIdAndUpdate(
      req.user._id,
      { name, phone, profileImage },
      { new: true, runValidators: true }
    );
    res.json({ success: true, user });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Change password
 * @route   PUT /api/auth/password
 * @access  Private
 */
const changePassword = async (req, res, next) => {
  try {
    const { currentPassword, newPassword } = req.body;
    const user = await User.findById(req.user._id).select('+password');

    const isMatch = await user.comparePassword(currentPassword);
    if (!isMatch) {
      return res.status(401).json({ success: false, message: 'Current password is incorrect' });
    }

    user.password = newPassword;
    await user.save();

    sendTokenResponse(user, 200, res);
  } catch (error) {
    next(error);
  }
};

module.exports = { register, login, getMe, updateProfile, changePassword };
