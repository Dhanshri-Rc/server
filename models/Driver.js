const mongoose = require('mongoose');

const driverSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    unique: true,
  },
  licenseNumber: {
    type: String,
    required: [true, 'License number is required'],
    unique: true,
  },
  vehicleType: {
    type: String,
    enum: ['bike', 'mini_truck', 'large_truck'],
    required: [true, 'Vehicle type is required'],
  },
  vehicleNumber: {
    type: String,
    required: [true, 'Vehicle number is required'],
    uppercase: true,
  },
  vehicleModel: {
    type: String,
    required: [true, 'Vehicle model is required'],
  },
  isOnline: {
    type: Boolean,
    default: false,
  },
  isVerified: {
    type: Boolean,
    default: false,
  },
  currentLocation: {
    lat: { type: Number, default: 0 },
    lng: { type: Number, default: 0 },
    updatedAt: { type: Date, default: Date.now },
  },
  rating: {
    average: { type: Number, default: 0 },
    count: { type: Number, default: 0 },
  },
  earnings: {
    total: { type: Number, default: 0 },
    today: { type: Number, default: 0 },
    thisWeek: { type: Number, default: 0 },
    thisMonth: { type: Number, default: 0 },
  },
  totalDeliveries: {
    type: Number,
    default: 0,
  },
  documents: {
    license: { type: String, default: '' },
    insurance: { type: String, default: '' },
    registration: { type: String, default: '' },
  },
  bankDetails: {
    accountNumber: String,
    ifscCode: String,
    accountHolderName: String,
  },
}, { timestamps: true });

module.exports = mongoose.model('Driver', driverSchema);
