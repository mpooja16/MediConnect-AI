const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const compression = require('compression');
const cookieParser = require('cookie-parser');
const mongoSanitize = require('express-mongo-sanitize');
const morgan = require('morgan');
const xss = require('xss-clean');

const { clientUrl, isDev } = require('./config/env');
const logger = require('./config/logger');
const routes = require('./routes');
const rateLimiter = require('./middlewares/rateLimiter.middleware');
const notFoundMiddleware = require('./middlewares/notFound.middleware');
const errorHandlerMiddleware = require('./middlewares/errorHandler.middleware');

const app = express();

// ── Security headers ──
app.use(helmet());

// ── CORS — only the configured frontend origin, with credentials for cookies ──
app.use(
  cors({
    origin: clientUrl,
    credentials: true,
    methods: ['GET', 'POST', 'PATCH', 'PUT', 'DELETE'],
  })
);

// ── Body parsing (bounded size — prevents large-payload DoS) ──
app.use(express.json({ limit: '10kb' }));
app.use(express.urlencoded({ extended: true, limit: '10kb' }));
app.use(cookieParser());

// ── Response compression ──
app.use(compression());

// ── Sanitization against NoSQL injection (strips $ and . operators from input) ──
app.use(mongoSanitize());

// ── Sanitization against XSS in request body/query/params ──
app.use(xss());

// ── HTTP request logging piped into Winston (Part 3) ──
app.use(morgan(isDev ? 'dev' : 'combined', { stream: logger.stream }));

// ── General API-wide rate limit (per-route stricter limits layered on top — Parts 4, 9) ──
app.use('/api/', rateLimiter());

// ── Mount all application routes ──
app.use('/api/v1', routes);

// ── 404 for anything unmatched ──
app.use(notFoundMiddleware);

// ── Global error handler — MUST be last ──
app.use(errorHandlerMiddleware);

module.exports = app;