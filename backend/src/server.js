const http = require('http');
const app = require('./app');
const connectDB = require('./config/db');
const { initSocket } = require('./config/socket');
const { port, env } = require('./config/env');
const logger = require('./config/logger');
const { startMedicineReminderJob } = require('./jobs/medicineReminder.job');

const httpServer = http.createServer(app);

// Socket.IO attaches to the same underlying HTTP server as Express —
// they share one port, avoiding the need for a separate WS-only process.
initSocket(httpServer);

const startServer = async () => {
  await connectDB();

  httpServer.listen(port, () => {
    logger.info(`🚀 MediConnect AI API running in ${env} mode on port ${port}`);
  });

  // Background jobs start only after DB connection is confirmed healthy —
  // starting them earlier risks the cron firing before Mongoose is ready.
  startMedicineReminderJob();
};

startServer();

// ── Catch anything Winston's own handlers (Part 3) might miss at the process level ──
process.on('unhandledRejection', (err) => {
  logger.error(`UNHANDLED REJECTION! 💥 ${err.name}: ${err.message}`);
  logger.error(err.stack);
  // Graceful shutdown: stop accepting new connections, let in-flight
  // requests finish, THEN exit — abruptly killing the process mid-request
  // would return connection-reset errors to users who did nothing wrong.
  httpServer.close(() => {
    process.exit(1);
  });
});

process.on('uncaughtException', (err) => {
  logger.error(`UNCAUGHT EXCEPTION! 💥 ${err.name}: ${err.message}`);
  logger.error(err.stack);
  process.exit(1); // uncaught exceptions leave the process in an undefined
                    // state — no graceful drain attempted, exit immediately
});

module.exports = httpServer; // exported for supertest integration tests (Part 13)