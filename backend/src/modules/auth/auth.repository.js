const User = require('../users/user.model');
const Patient = require('../patients/patient.model');
const Doctor = require('../doctors/doctor.model');

class AuthRepository {
  async findByEmail(email, withPassword = false) {
    const query = User.findOne({ email: email.toLowerCase() });
    if (withPassword) query.select('+password');
    return query;
  }

  async findById(id, withPassword = false) {
    const query = User.findById(id);
    if (withPassword) query.select('+password');
    return query;
  }

  async createPatient(data) {
    return Patient.create(data);
  }

  async createDoctor(data) {
    return Doctor.create({ ...data, isVerified: false });
  }

  async addRefreshToken(userId, tokenData) {
    return User.findByIdAndUpdate(
      userId,
      { $push: { refreshTokens: tokenData } },
      { new: true }
    );
  }

  async removeRefreshToken(userId, token) {
    return User.findByIdAndUpdate(userId, {
      $pull: { refreshTokens: { token } },
    });
  }

  async removeAllRefreshTokens(userId) {
    return User.findByIdAndUpdate(userId, { $set: { refreshTokens: [] } });
  }

  async findByRefreshToken(token) {
    return User.findOne({ 'refreshTokens.token': token }).select('+password');
  }

  async incrementLoginAttempts(userId) {
    return User.findByIdAndUpdate(userId, { $inc: { loginAttempts: 1 } });
  }

  async resetLoginAttempts(userId) {
    return User.findByIdAndUpdate(userId, {
      $set: { loginAttempts: 0, lockUntil: null, lastLoginAt: new Date() },
    });
  }

  async lockAccount(userId, lockUntil) {
    return User.findByIdAndUpdate(userId, { $set: { lockUntil } });
  }
}

module.exports = new AuthRepository();
