const winston = require('winston');
const { isProd } = require('./env');

const { combine, timestamp, printf, colorize, errors, json } = winston.format;

// ── Human-readable format for local development ──
const devFormat = combine(
  colorize(),
  timestamp({ format: 'HH:mm:ss' }),
  errors({ stack: true }),
  printf(({ level, message, timestamp, stack }) => {
    return `[${timestamp}] ${level}: ${stack || message}`;
  })
);

// ── Structured JSON for production (ingestible by log aggregators) ──
const prodFormat = combine(
  timestamp(),
  errors({ stack: true }),
  json()
);

const logger = winston.createLogger({
  level: isProd ? 'info' : 'debug',
  format: isProd ? prodFormat : devFormat,
  transports: [
    new winston.transports.Console(),
    ...(isProd
      ? [
          new winston.transports.File({ filename: 'logs/error.log', level: 'error' }),
          new winston.transports.File({ filename: 'logs/combined.log' }),
        ]
      : []),
  ],
  exceptionHandlers: [new winston.transports.Console()],
  rejectionHandlers: [new winston.transports.Console()],
});

// ── Stream interface so Morgan (HTTP logger) can pipe into Winston ──
logger.stream = {
  write: (message) => logger.info(message.trim()),
};

module.exports = logger;
