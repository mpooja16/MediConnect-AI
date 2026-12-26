const AppError = require('../../utils/AppError');
const userRepository = require('./user.repository');
const { uploadToCloudinary, deleteFromCloudinary } = require('../../utils/cloudinaryUpload');

const ALLOWED_SELF_UPDATE_FIELDS = ['name', 'phone']; // whitelist — never allow role/email self-change here

class UserService {
  async getProfile(userId) {
    const user = await userRepository.findById(userId);
    if (!user) throw new AppError('User not found', 404, 'USER_NOT_FOUND');
    return user;
  }

  async updateProfile(userId, updates) {
    // Explicit whitelist — even if extra fields survive validation upstream,
    // this is the last line of defense against a user PATCHing their own role.
    const safeUpdates = {};
    for (const field of ALLOWED_SELF_UPDATE_FIELDS) {
      if (updates[field] !== undefined) safeUpdates[field] = updates[field];
    }

    const user = await userRepository.updateById(userId, safeUpdates);
    if (!user) throw new AppError('User not found', 404, 'USER_NOT_FOUND');
    return user;
  }

  async updateAvatar(userId, fileBuffer) {
    const user = await userRepository.findById(userId);
    if (!user) throw new AppError('User not found', 404, 'USER_NOT_FOUND');

    // Delete old avatar from Cloudinary before uploading new one (avoid orphaned files)
    if (user.avatar?.publicId) {
      await deleteFromCloudinary(user.avatar.publicId, 'image');
    }

    const { url, publicId } = await uploadToCloudinary(fileBuffer, 'mediconnect/avatars', 'image');

    return userRepository.updateById(userId, {
      avatar: { url, publicId },
    });
  }

  async deactivateAccount(userId) {
    return userRepository.deactivate(userId);
  }

  // ── Admin-only ──
  async listUsers(filters) {
    return userRepository.findAll(filters);
  }

  async adminDeactivateUser(userId) {
    const user = await userRepository.deactivate(userId);
    if (!user) throw new AppError('User not found', 404, 'USER_NOT_FOUND');
    return user;
  }

  async adminReactivateUser(userId) {
    const user = await userRepository.reactivate(userId);
    if (!user) throw new AppError('User not found', 404, 'USER_NOT_FOUND');
    return user;
  }
}

module.exports = new UserService();
