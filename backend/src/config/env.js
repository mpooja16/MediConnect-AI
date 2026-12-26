const Joi = require('joi');
require('dotenv').config();

// ── Define and validate the exact shape of required env vars ──
const envSchema = Joi.object({
  NODE_ENV: Joi.string()
    .valid('development', 'production', 'test')
    .default('development'),

  PORT: Joi.number().default(5000),

  // Database
  MONGODB_URI: Joi.string().uri().required()
    .description('MongoDB Atlas connection string'),

  // JWT
  JWT_ACCESS_SECRET: Joi.string().min(32).required()
    .description('Secret for signing access tokens'),
  JWT_REFRESH_SECRET: Joi.string().min(32).required()
    .description('Secret for signing refresh tokens'),
  JWT_ACCESS_EXPIRES_IN: Joi.string().default('15m'),
  JWT_REFRESH_EXPIRES_IN: Joi.string().default('7d'),

  // Cloudinary
  CLOUDINARY_CLOUD_NAME: Joi.string().required(),
  CLOUDINARY_API_KEY: Joi.string().required(),
  CLOUDINARY_API_SECRET: Joi.string().required(),

  // AI Providers
  OPENAI_API_KEY: Joi.string().allow('').optional(),
  ANTHROPIC_API_KEY: Joi.string().allow('').optional(),
  AI_PROVIDER: Joi.string().valid('openai', 'anthropic').default('anthropic'),

  // Email (for password reset, notifications)
  SMTP_HOST: Joi.string().required(),
  SMTP_PORT: Joi.number().default(587),
  SMTP_USER: Joi.string().required(),
  SMTP_PASSWORD: Joi.string().required(),
  EMAIL_FROM: Joi.string().email().required(),

  // Client
  CLIENT_URL: Joi.string().uri().required(),

  // Rate limiting
  RATE_LIMIT_WINDOW_MS: Joi.number().default(15 * 60 * 1000),
  RATE_LIMIT_MAX_REQUESTS: Joi.number().default(100),
})
  .unknown(true) // allow other env vars (e.g. system-level ones) without failing
  .required();

const { error, value: validatedEnv } = envSchema.validate(process.env, {
  abortEarly: false, // report ALL missing/invalid vars at once, not just the first
});

if (error) {
  // Fail fast, loudly, before the server ever starts accepting traffic
  console.error('❌ Invalid environment configuration:');
  error.details.forEach((detail) => console.error(`   - ${detail.message}`));
  process.exit(1);
}

module.exports = {
  env: validatedEnv.NODE_ENV,
  port: validatedEnv.PORT,
  isProd: validatedEnv.NODE_ENV === 'production',
  isDev: validatedEnv.NODE_ENV === 'development',
  isTest: validatedEnv.NODE_ENV === 'test',

  mongoUri: validatedEnv.MONGODB_URI,

  jwt: {
    accessSecret: validatedEnv.JWT_ACCESS_SECRET,
    refreshSecret: validatedEnv.JWT_REFRESH_SECRET,
    accessExpiresIn: validatedEnv.JWT_ACCESS_EXPIRES_IN,
    refreshExpiresIn: validatedEnv.JWT_REFRESH_EXPIRES_IN,
  },

  cloudinary: {
    cloudName: validatedEnv.CLOUDINARY_CLOUD_NAME,
    apiKey: validatedEnv.CLOUDINARY_API_KEY,
    apiSecret: validatedEnv.CLOUDINARY_API_SECRET,
  },

  ai: {
    provider: validatedEnv.AI_PROVIDER,
    openaiApiKey: validatedEnv.OPENAI_API_KEY,
    anthropicApiKey: validatedEnv.ANTHROPIC_API_KEY,
  },

  smtp: {
    host: validatedEnv.SMTP_HOST,
    port: validatedEnv.SMTP_PORT,
    user: validatedEnv.SMTP_USER,
    password: validatedEnv.SMTP_PASSWORD,
    from: validatedEnv.EMAIL_FROM,
  },

  clientUrl: validatedEnv.CLIENT_URL,

  rateLimit: {
    windowMs: validatedEnv.RATE_LIMIT_WINDOW_MS,
    maxRequests: validatedEnv.RATE_LIMIT_MAX_REQUESTS,
  },
};
