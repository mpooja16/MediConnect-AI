/**
 * One-off script to create the very first admin account.
 * Run manually during initial deployment setup: `npm run seed:admin`
 * Safe to re-run — it's idempotent (checks for an existing admin first).
 */
require('dotenv').config();
const mongoose = require('mongoose');
const readline = require('readline');
const User = require('../src/modules/users/user.model');
const { mongoUri } = require('../src/config/env');
const logger = require('../src/config/logger');

const prompt = (question) => {
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  return new Promise((resolve) => rl.question(question, (answer) => {
    rl.close();
    resolve(answer);
  }));
};

const seedAdmin = async () => {
  await mongoose.connect(mongoUri);

  const existingAdmin = await User.findOne({ role: 'admin' });
  if (existingAdmin) {
    logger.info(`✅ An admin account already exists (${existingAdmin.email}). No action taken.`);
    await mongoose.disconnect();
    process.exit(0);
  }

  logger.info('No admin account found. Creating the first admin...');

  // Credentials from env vars if provided (CI/scripted deploys), otherwise
  // prompt interactively (first-time manual setup) — never hardcoded.
  const name = process.env.SEED_ADMIN_NAME || (await prompt('Admin name: '));
  const email = process.env.SEED_ADMIN_EMAIL || (await prompt('Admin email: '));
  const password = process.env.SEED_ADMIN_PASSWORD || (await prompt('Admin password (min 8 chars): '));
  const phone = process.env.SEED_ADMIN_PHONE || (await prompt('Admin phone (e.g. +911234567890): '));

  const admin = await User.create({ name, email, password, phone, role: 'admin', isEmailVerified: true });

  logger.info(`✅ Admin account created successfully: ${admin.email}`);
  await mongoose.disconnect();
  process.exit(0);
};

seedAdmin().catch((err) => {
  logger.error(`❌ Failed to seed admin: ${err.message}`);
  process.exit(1);
});