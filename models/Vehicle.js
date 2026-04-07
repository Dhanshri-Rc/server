const mongoose = require('mongoose');

// Vehicle pricing model
const vehicleSchema = new mongoose.Schema({
  type: {
    type: String,
    enum: ['bike', 'mini_truck', 'large_truck'],
    required: true,
    unique: true,
  },
  displayName: { type: String, required: true },
  description: { type: String },
  icon: { type: String, default: '🚗' },
  basePrice: { type: Number, required: true }, // INR
  pricePerKm: { type: Number, required: true }, // INR per km
  maxWeight: { type: Number }, // kg
  maxDistance: { type: Number }, // km
  isActive: { type: Boolean, default: true },
  estimatedTimePerKm: { type: Number, default: 3 }, // minutes per km
}, { timestamps: true });

const Vehicle = mongoose.model('Vehicle', vehicleSchema);

// Payment model
const paymentSchema = new mongoose.Schema({
  order: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Order',
    required: true,
  },
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  amount: { type: Number, required: true },
  currency: { type: String, default: 'INR' },
  method: {
    type: String,
    enum: ['razorpay', 'cash', 'wallet'],
    required: true,
  },
  status: {
    type: String,
    enum: ['created', 'authorized', 'captured', 'refunded', 'failed'],
    default: 'created',
  },
  razorpayOrderId: String,
  razorpayPaymentId: String,
  razorpaySignature: String,
  failureReason: String,
  refundId: String,
  refundedAt: Date,
}, { timestamps: true });

const Payment = mongoose.model('Payment', paymentSchema);

module.exports = { Vehicle, Payment };
