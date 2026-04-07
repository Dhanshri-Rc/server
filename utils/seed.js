/**
 * Database Seed Script
 * Run: node server/utils/seed.js
 * Creates demo admin, customer, and driver accounts
 */

require('dotenv').config({ path: require('path').join(__dirname, '../.env') });
const mongoose = require('mongoose');
const User = require('../models/User');
const Driver = require('../models/Driver');

const seed = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI || 'mongodb://localhost:27017/logistics_app');
    console.log('✅ Connected to MongoDB');
await User.deleteMany();
await Driver.deleteMany();
    // Clean existing demo accounts
    await User.deleteMany({ email: { $in: ['admin@demo.com', 'customer@demo.com', 'driver@demo.com'] } });

    // Create admin
    const admin = await User.create({
      name: 'Admin User',
      email: 'admin@demo.com',
      phone: '9000000001',
      password: 'password123',
      role: 'admin',
    });
    console.log('✅ Admin created:', admin.email);

    // Create customer
    const customer = await User.create({
      name: 'Rahul Sharma',
      email: 'customer@demo.com',
      phone: '9000000002',
      password: 'password123',
      role: 'customer',
    });
    console.log('✅ Customer created:', customer.email);

    // Create driver
    const driverUser = await User.create({
      name: 'Suresh Kumar',
      email: 'driver@demo.com',
      phone: '9000000003',
      password: 'password123',
      role: 'driver',
    });

    await Driver.deleteOne({ user: driverUser._id });
    await Driver.create({
      user: driverUser._id,
      licenseNumber: 'MH12DL2024001',
      vehicleType: 'bike',
      vehicleNumber: 'MH12AB1234',
      vehicleModel: 'Honda Activa',
      isVerified: true,
      rating: { average: 4.8, count: 45 },
      totalDeliveries: 45,
      earnings: { total: 12500, today: 0, thisWeek: 0, thisMonth: 0 },
    });
    console.log('✅ Driver created:', driverUser.email);

    console.log('\n🎉 Seed complete! Demo credentials:');
    console.log('   Admin:    admin@demo.com    / password123');
    console.log('   Customer: customer@demo.com / password123');
    console.log('   Driver:   driver@demo.com   / password123\n');

    await mongoose.disconnect();
    process.exit(0);
  } catch (err) {
    console.error('❌ Seed failed:', err.message);
    process.exit(1);
  }
};

seed();
