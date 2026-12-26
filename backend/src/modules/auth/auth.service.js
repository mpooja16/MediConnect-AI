const crypto = require('crypto');
const AppError = require('../../utils/AppError');
const authRepository = require('./auth.repository');
const {
  generateAccessToken,
  generateRefreshToken,
  verifyRefreshToken,
} = require('../../utils/generateTokens');
const emailService = require('../notifications/email.service');
const logger = require('../../config/logger');

const MAX_LOGIN_ATTEMPTS = 5;
const LOCK_DURATION_MS = 30 * 60 * 1000; // 30 minutes

class AuthService {
  async register(data) {
    const existingUser = await authRepository.findByEmail(data.email);
    if (existingUser) {
      throw new AppError('An account with this email already exists', 409, 'EMAIL_TAKEN');
    }

    let user;
    if (data.role === 'patient') {
      user = await authRepository.createPatient(data);
    } else if (data.role === 'doctor') {
      user = await authRepository.createDoctor(data);
    } else {
      throw new AppError('Invalid role for self-registration', 400, 'INVALID_ROLE');
    }

    // Fire-and-forget welcome email; failure to send shouldn't fail registration
    emailService.sendWelcomeEmail(user).catch((err) =>
      logger.error(`Failed to send welcome email to ${user.email}: ${err.message}`)
    );

    return this._issueTokenPair(user);
  }

  async login(email, password, deviceInfo) {
    const user = await authRepository.findByEmail(email, true); // include password

    // Deliberately vague error for both "no such user" and "wrong password" —
    // prevents attackers from enumerating which emails are registered.
    const invalidCredsError = new AppError('Invalid email or password', 401, 'INVALID_CREDENTIALS');

    if (!user) throw invalidCredsError;

    if (user.isLocked) {
      const minutesLeft = Math.ceil((user.lockUntil - Date.now()) / 60000);
      throw new AppError(
        `Account temporarily locked due to multiple failed attempts. Try again in ${minutesLeft} minute(s).`,
        423,
        'ACCOUNT_LOCKED'
      );
    }

    if (!user.isActive) {
      throw new AppError('This account has been deactivated. Contact support.', 403, 'ACCOUNT_DEACTIVATED');
    }

    const isPasswordValid = await user.comparePassword(password);

    if (!isPasswordValid) {
      await authRepository.incrementLoginAttempts(user._id);
      const updatedAttempts = user.loginAttempts + 1;

      if (updatedAttempts >= MAX_LOGIN_ATTEMPTS) {
        await authRepository.lockAccount(user._id, new Date(Date.now() + LOCK_DURATION_MS));
      }
      throw invalidCredsError;
    }

    await authRepository.resetLoginAttempts(user._id);

    return this._issueTokenPair(user, deviceInfo);
  }

  async refreshAccessToken(refreshToken) {
    if (!refreshToken) {
      throw new AppError('Refresh token missing', 401, 'MISSING_REFRESH_TOKEN');
    }

    let decoded;
    try {
      decoded = verifyRefreshToken(refreshToken);
    } catch (err) {
      throw new AppError('Invalid or expired refresh token', 401, 'INVALID_REFRESH_TOKEN');
    }

    const user = await authRepository.findByRefreshToken(refreshToken);

    if (!user) {
      // Token was valid JWT but not found in DB → possible theft/reuse of a
      // previously-rotated-out token. As a precaution, invalidate ALL sessions.
      logger.warn(`Refresh token reuse detected for user ID ${decoded.id}. Revoking all sessions.`);
      await authRepository.removeAllRefreshTokens(decoded.id);
      throw new AppError('Session invalid. Please log in again.', 401, 'REFRESH_TOKEN_REUSE');
    }

    if (!user.isActive) {
      throw new AppError('This account has been deactivated.', 403, 'ACCOUNT_DEACTIVATED');
    }

    // ── Rotation: remove the used token, issue a brand new pair ──
    await authRepository.removeRefreshToken(user._id, refreshToken);
    return this._issueTokenPair(user);
  }

  async logout(userId, refreshToken) {
    await authRepository.removeRefreshToken(userId, refreshToken);
    return true;
  }

  async logoutAllDevices(userId) {
    await authRepository.removeAllRefreshTokens(userId);
    return true;
  }

  async forgotPassword(email) {
    const user = await authRepository.findByEmail(email);
    // Always respond success-shaped, even if user doesn't exist —
    // prevents email enumeration via this endpoint.
    if (!user) return;

    const resetToken = user.createPasswordResetToken();
    await user.save({ validateBeforeSave: false });

    try {
      await emailService.sendPasswordResetEmail(user, resetToken);
    } catch (err) {
      user.passwordResetToken = undefined;
      user.passwordResetExpires = undefined;
      await user.save({ validateBeforeSave: false });
      logger.error(`Failed to send password reset email: ${err.message}`);
      throw new AppError('Failed to send reset email. Please try again later.', 500, 'EMAIL_SEND_FAILED');
    }
  }

  async resetPassword(token, newPassword) {
    const hashedToken = crypto.createHash('sha256').update(token).digest('hex');

    const User = require('../users/user.model');
    const user = await User.findOne({
      passwordResetToken: hashedToken,
      passwordResetExpires: { $gt: Date.now() },
    });

    if (!user) {
      throw new AppError('Token is invalid or has expired', 400, 'INVALID_RESET_TOKEN');
    }

    user.password = newPassword;
    user.passwordResetToken = undefined;
    user.passwordResetExpires = undefined;
    await user.save();

    // Invalidate all existing sessions — a password reset should log out
    // every device, including a potential attacker's.
    await authRepository.removeAllRefreshTokens(user._id);

    return true;
  }

  async changePassword(userId, currentPassword, newPassword) {
    const user = await authRepository.findById(userId, true);

    const isValid = await user.comparePassword(currentPassword);
    if (!isValid) {
      throw new AppError('Current password is incorrect', 401, 'INVALID_CURRENT_PASSWORD');
    }

    user.password = newPassword;
    await user.save();
    await authRepository.removeAllRefreshTokens(userId);

    return true;
  }

  // ── Private helper: issue access + refresh token pair ──
  async _issueTokenPair(user, deviceInfo = 'unknown') {
    const accessToken = generateAccessToken(user._id, user.role);
    const refreshToken = generateRefreshToken(user._id);

    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000); // 7 days
    await authRepository.addRefreshToken(user._id, {
      token: refreshToken,
      expiresAt,
      deviceInfo,
    });

    return {
      accessToken,
      refreshToken,
      user: user.toSafeObject(),
    };
  }
}

module.exports = new AuthService();
