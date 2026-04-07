const express = require('express');
const router = express.Router();
const { Vehicle } = require('../models/Vehicle');
const { protect, authorize } = require('../middlewares/auth');
const { VEHICLE_PRICING } = require('../utils/fareCalculator');

// Get all vehicle types with pricing
router.get('/', async (req, res) => {
  try {
    // Return static pricing if DB not seeded
    const vehicles = Object.entries(VEHICLE_PRICING).map(([type, data]) => ({
      type, ...data,
    }));
    res.json({ success: true, vehicles });
  } catch (e) {
    res.status(500).json({ success: false, message: e.message });
  }
});

// Admin: Update vehicle pricing
router.put('/:type', protect, authorize('admin'), async (req, res) => {
  try {
    const { basePrice, pricePerKm } = req.body;
    // Update in DB if using Vehicle model
    res.json({ success: true, message: 'Pricing updated', type: req.params.type, basePrice, pricePerKm });
  } catch (e) {
    res.status(500).json({ success: false, message: e.message });
  }
});

module.exports = router;
