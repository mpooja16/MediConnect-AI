const mongoose = require('mongoose');
const { mongoUri, isProd } = require('./env');
const logger = require('./logger');

const MAX_RETRIES = 5;
const RETRY_DELAY_MS = 5000;

mongoose.set('strictQuery', true);

const connectWithRetry = async (attempt = 1) => {
  try {
    await mongoose.connect(mongoUri, {
      maxPoolSize: 20,          // connection pool for concurrent requests
      serverSelectionTimeoutMS: 10000,
      socketTimeoutMS: 45000,
      family: 4,                // force IPv4, avoids some DNS resolution issues
    });
    logger.info(`✅ MongoDB connected (${mongoose.connection.host})`);
  } catch (err) {
    logger.error(`❌ MongoDB connection attempt ${attempt} failed: ${err.message}`);

    if (attempt >= MAX_RETRIES) {
      logger.error('🛑 Max MongoDB connection retries reached. Exiting process.');
      process.exit(1);
    }

    logger.warn(`⏳ Retrying MongoDB connection in ${RETRY_DELAY_MS / 1000}s...`);
    await new Promise((resolve) => setTimeout(resolve, RETRY_DELAY_MS));
    return connectWithRetry(attempt + 1);
  }
};

// ── Connection event listeners for observability ──
mongoose.connection.on('disconnected', () => {
  logger.warn('⚠️  MongoDB disconnected. Attempting to reconnect...');
});

mongoose.connection.on('reconnected', () => {
  logger.info('✅ MongoDB reconnected');
});

mongoose.connection.on('error', (err) => {
  logger.error(`MongoDB connection error: ${err.message}`);
});

// ── Graceful shutdown ──
const gracefulShutdown = async (signal) => {
  logger.info(`${signal} received. Closing MongoDB connection...`);
  await mongoose.connection.close();
  logger.info('MongoDB connection closed. Exiting process.');
  process.exit(0);
};

process.on('SIGINT', () => gracefulShutdown('SIGINT'));
process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));

module.exports = connectWithRetry;
