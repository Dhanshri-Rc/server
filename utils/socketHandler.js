/**
 * Socket.IO Event Handler
 * Handles real-time events for tracking, order updates, driver location
 */

const socketHandler = (io) => {
  // Store connected users: userId -> socketId
  const connectedUsers = new Map();
  const connectedDrivers = new Map();

  io.on('connection', (socket) => {
    console.log(`🔌 Socket connected: ${socket.id}`);

    // User joins their personal room
    socket.on('join', ({ userId, role }) => {
      socket.join(`user:${userId}`);
      connectedUsers.set(userId, socket.id);

      if (role === 'driver') {
        connectedDrivers.set(userId, socket.id);
      }

      console.log(`👤 ${role} ${userId} joined room`);
    });

    // Driver updates their location
    socket.on('driver:location_update', ({ driverId, orderId, lat, lng }) => {
      // Broadcast to the order room
      if (orderId) {
        io.to(`order:${orderId}`).emit('driver:location', { driverId, lat, lng, timestamp: new Date() });
      }
      // Update driver's global room
      io.to(`driver:${driverId}`).emit('location_updated', { lat, lng });
    });

    // Customer joins order tracking room
    socket.on('join:order', ({ orderId, userId }) => {
      socket.join(`order:${orderId}`);
      console.log(`📦 User ${userId} tracking order ${orderId}`);
    });

    // Driver joins order room for that order
    socket.on('driver:join_order', ({ orderId, driverId }) => {
      socket.join(`order:${orderId}`);
      console.log(`🚗 Driver ${driverId} joined order ${orderId}`);
    });

    // Order status update (from driver app)
    socket.on('order:status_update', ({ orderId, status, customerId }) => {
      // Notify customer
      io.to(`user:${customerId}`).emit('order:status_changed', { orderId, status, timestamp: new Date() });
      // Notify all in order room
      io.to(`order:${orderId}`).emit('order:status_changed', { orderId, status, timestamp: new Date() });
    });

    // New order notification to all available drivers (broadcast from server)
    socket.on('new_order_broadcast', ({ order }) => {
      io.emit('new:order_available', { order });
    });

    // Driver accepts order
    socket.on('driver:accept_order', ({ orderId, driverId, customerId }) => {
      io.to(`user:${customerId}`).emit('order:driver_assigned', {
        orderId,
        driverId,
        message: 'Driver has accepted your order',
      });
    });

    // Driver goes online/offline
    socket.on('driver:status_change', ({ driverId, isOnline }) => {
      socket.broadcast.emit('driver:availability_changed', { driverId, isOnline });
    });

    // Disconnect cleanup
    socket.on('disconnect', () => {
      // Remove from maps
      connectedUsers.forEach((socketId, userId) => {
        if (socketId === socket.id) connectedUsers.delete(userId);
      });
      connectedDrivers.forEach((socketId, driverId) => {
        if (socketId === socket.id) connectedDrivers.delete(driverId);
      });
      console.log(`❌ Socket disconnected: ${socket.id}`);
    });
  });

  // Helper to emit to specific user
  io.emitToUser = (userId, event, data) => {
    io.to(`user:${userId}`).emit(event, data);
  };

  // Helper to emit to all drivers
  io.emitToDrivers = (event, data) => {
    connectedDrivers.forEach((socketId) => {
      io.to(socketId).emit(event, data);
    });
  };

  return { connectedUsers, connectedDrivers };
};

module.exports = socketHandler;
