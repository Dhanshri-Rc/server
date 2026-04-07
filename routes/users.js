// users.js
const express = require('express');
const userRouter = express.Router();
const User = require('../models/User');
const { protect } = require('../middlewares/auth');

userRouter.get('/:id', protect, async (req, res) => {
  try {
    const user = await User.findById(req.params.id).select('-password');
    if (!user) return res.status(404).json({ success: false, message: 'User not found' });
    res.json({ success: true, user });
  } catch (e) { res.status(500).json({ success: false, message: e.message }); }
});

module.exports = userRouter;
