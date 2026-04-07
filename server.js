// /**
//  * Server Entry Point
//  * Logistics Platform - Porter/Ola Clone
//  */
// require('dotenv').config();
// const express = require('express');
// const http = require('http');
// const { Server } = require('socket.io');
// const cors = require('cors');
// const helmet = require('helmet');
// const morgan = require('morgan');
// const rateLimit = require('express-rate-limit');
// require('dotenv').config();

// const connectDB = require('./config/db');
// const errorHandler = require('./middlewares/errorHandler');

// // Route imports
// const authRoutes = require('./routes/auth');
// const userRoutes = require('./routes/users');
// const driverRoutes = require('./routes/drivers');
// const orderRoutes = require('./routes/orders');
// const adminRoutes = require('./routes/admin');
// const paymentRoutes = require('./routes/payments');
// const vehicleRoutes = require('./routes/vehicles');

// // Initialize app
// const app = express();
// const server = http.createServer(app);

// // Socket.IO setup with CORS
// const io = new Server(server, {
//   cors: {
//     origin: process.env.CLIENT_URL || 'http://localhost:5173',
//     methods: ['GET', 'POST'],
//     credentials: true,
//   },
// });

// // Connect to MongoDB
// connectDB();

// // Security middleware
// app.use(helmet());

// // CORS
// app.use(cors({
//   origin: process.env.CLIENT_URL || 'http://localhost:5173',
//   credentials: true,
// }));

// // Rate limiting
// const limiter = rateLimit({
//   windowMs: 15 * 60 * 1000, // 15 minutes
//   max: 100,
//   message: { success: false, message: 'Too many requests, please try again later.' },
// });
// app.use('/api/', limiter);

// // Body parsing
// app.use(express.json({ limit: '10mb' }));
// app.use(express.urlencoded({ extended: true }));

// // Logging in development
// if (process.env.NODE_ENV === 'development') {
//   app.use(morgan('dev'));
// }

// // Make io accessible to routes
// app.use((req, res, next) => {
//   req.io = io;
//   next();
// });

// // API Routes
// app.use('/api/auth', authRoutes);
// app.use('/api/users', userRoutes);
// app.use('/api/drivers', driverRoutes);
// app.use('/api/orders', orderRoutes);
// app.use('/api/admin', adminRoutes);
// app.use('/api/payments', paymentRoutes);
// app.use('/api/vehicles', vehicleRoutes);

// // Health check
// app.get('/api/health', (req, res) => {
//   res.json({ success: true, message: 'Server is running', timestamp: new Date() });
// });

// // Socket.IO connection handling
// require('./utils/socketHandler')(io);

// // Error handler (must be last)
// app.use(errorHandler);

// const PORT = process.env.PORT || 5000;
// server.listen(PORT, () => {
//   console.log(`🚀 Server running on port ${PORT} in ${process.env.NODE_ENV} mode`);
// });

// module.exports = { app, io };


/**
 * Server Entry Point
 * Logistics Platform - Porter/Ola Clone
 */
require('dotenv').config();
const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const rateLimit = require('express-rate-limit');

const connectDB = require('./config/db');
const errorHandler = require('./middlewares/errorHandler');

// Route imports
const authRoutes = require('./routes/auth');
const userRoutes = require('./routes/users');
const driverRoutes = require('./routes/drivers');
const orderRoutes = require('./routes/orders');
const adminRoutes = require('./routes/admin');
const paymentRoutes = require('./routes/payments');
const vehicleRoutes = require('./routes/vehicles');

// Initialize app
const app = express();
const server = http.createServer(app);

// Socket.IO setup with CORS
const io = new Server(server, {
  cors: {
    origin: process.env.CLIENT_URL || 'http://localhost:5173',
    methods: ['GET', 'POST'],
    credentials: true,
  },
});

// Connect to MongoDB
connectDB();

// Security middleware
app.use(helmet());

// CORS
app.use(cors({
  origin: process.env.CLIENT_URL || 'http://localhost:5173',
  credentials: true,
}));

// ✅ Rate limiting (FIXED - removed global usage)
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100,
  message: { success: false, message: 'Too many requests, please try again later.' },
});

// Body parsing
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// Logging in development
if (process.env.NODE_ENV === 'development') {
  app.use(morgan('dev'));
}

// Make io accessible to routes
app.use((req, res, next) => {
  req.io = io;
  next();
});
app.get("/", (req, res) => {
  res.json({
    status: "success",
    message: "SwiftMove API is running 🚀"
  });
});
// ✅ API Routes (FIXED LIMITER PLACEMENT)
app.use('/api/auth', authRoutes); // ❌ no limiter
app.use('/api/users', userRoutes);
app.use('/api/drivers', driverRoutes);

app.use('/api/orders', limiter, orderRoutes);     // ✅ limiter applied
app.use('/api/payments', limiter, paymentRoutes); // ✅ limiter applied
app.use('/api/admin', limiter, adminRoutes);      // ✅ limiter applied

app.use('/api/vehicles', vehicleRoutes);

// Health check
app.get('/api/health', (req, res) => {
  res.json({ success: true, message: 'Server is running', timestamp: new Date() });
});

// Socket.IO connection handling
require('./utils/socketHandler')(io);

// Error handler (must be last)
app.use(errorHandler);

const PORT = process.env.PORT || 5000;
server.listen(PORT, () => {
  console.log(`🚀 Server running on port ${PORT} in ${process.env.NODE_ENV} mode`);
});

module.exports = { app, io };