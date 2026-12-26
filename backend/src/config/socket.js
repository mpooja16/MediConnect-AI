const { Server } = require('socket.io');
const { verifyAccessToken } = require('../utils/generateTokens');
const { clientUrl } = require('./env');
const logger = require('./logger');

let io;

const initSocket = (httpServer) => {
  io = new Server(httpServer, {
    cors: {
      origin: clientUrl,
      credentials: true,
    },
    pingTimeout: 60000,
  });

  // ── Authenticate every socket connection at handshake time ──
  io.use((socket, next) => {
    try {
      const token = socket.handshake.auth?.token;
      if (!token) {
        return next(new Error('Authentication required'));
      }
      const decoded = verifyAccessToken(token);
      socket.userId = decoded.id;
      socket.userRole = decoded.role;
      next();
    } catch (err) {
      next(new Error('Invalid or expired token'));
    }
  });

  io.on('connection', (socket) => {
    logger.info(`Socket connected: user ${socket.userId} (${socket.id})`);

    // Join this user's personal room — enables targeted notification delivery
    // regardless of how many devices/tabs they have open.
    socket.join(`user:${socket.userId}`);

    require('../sockets/chat.socket')(io, socket);
    require('../sockets/notification.socket')(io, socket);

    socket.on('disconnect', () => {
      logger.info(`Socket disconnected: user ${socket.userId} (${socket.id})`);
    });
  });

  return io;
};

const getIO = () => {
  if (!io) throw new Error('Socket.IO not initialized. Call initSocket() first.');
  return io;
};

module.exports = { initSocket, getIO };