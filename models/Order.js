const mongoose = require('mongoose');

const orderSchema = new mongoose.Schema({
  customer: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  driver: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Driver',
    default: null,
  },
  vehicleType: {
    type: String,
    enum: ['bike', 'mini_truck', 'large_truck'],
    required: true,
  },
  pickup: {
    address: { type: String, required: true },
    lat: { type: Number, required: true },
    lng: { type: Number, required: true },
  },
  dropoff: {
    address: { type: String, required: true },
    lat: { type: Number, required: true },
    lng: { type: Number, required: true },
  },
  distance: {
    type: Number, // in km
    required: true,
  },
  estimatedTime: {
    type: Number, // in minutes
    default: 0,
  },
  fare: {
    base: { type: Number, required: true },
    perKm: { type: Number, required: true },
    total: { type: Number, required: true },
    currency: { type: String, default: 'INR' },
  },
  status: {
    type: String,
    enum: ['pending', 'accepted', 'picked', 'delivered', 'cancelled'],
    default: 'pending',
  },
  statusHistory: [{
    status: String,
    timestamp: { type: Date, default: Date.now },
    note: String,
  }],
  packageDetails: {
    description: String,
    weight: Number, // in kg
    fragile: { type: Boolean, default: false },
  },
  payment: {
    method: { type: String, enum: ['online', 'cash'], default: 'online' },
    status: { type: String, enum: ['pending', 'paid', 'failed', 'refunded'], default: 'pending' },
    razorpayOrderId: String,
    razorpayPaymentId: String,
    paidAt: Date,
  },
  rating: {
    score: { type: Number, min: 1, max: 5 },
    review: String,
    ratedAt: Date,
  },
  cancellationReason: String,
  notes: String,
}, { timestamps: true });

// Index for efficient querying
orderSchema.index({ customer: 1, status: 1 });
orderSchema.index({ driver: 1, status: 1 });
orderSchema.index({ createdAt: -1 });

module.exports = mongoose.model('Order', orderSchema);
