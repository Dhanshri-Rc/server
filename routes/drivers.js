// ==================== drivers.js ====================
const express = require('express');
const driverRouter = express.Router();
const { getDriverProfile, toggleAvailability, updateLocation, getEarnings, updateDriverProfile } = require('../controllers/driverController');
const { protect, authorize } = require('../middlewares/auth');

driverRouter.get('/profile', protect, authorize('driver'), getDriverProfile);
driverRouter.put('/profile', protect, authorize('driver'), updateDriverProfile);
driverRouter.put('/availability', protect, authorize('driver'), toggleAvailability);
driverRouter.put('/location', protect, authorize('driver'), updateLocation);
driverRouter.get('/earnings', protect, authorize('driver'), getEarnings);

module.exports = driverRouter;
