const User = require('./user.model');

class UserRepository {
  async findById(id) {
    return User.findById(id);
  }

  async updateById(id, updates) {
    return User.findByIdAndUpdate(id, updates, {
      new: true,
      runValidators: true,
    });
  }

  async deactivate(id) {
    return User.findByIdAndUpdate(id, { isActive: false }, { new: true });
  }

  async reactivate(id) {
    return User.findByIdAndUpdate(id, { isActive: true }, { new: true });
  }

  async findAll({ role, isActive, search, page = 1, limit = 20 }) {
    const query = {};
    if (role) query.role = role;
    if (isActive !== undefined) query.isActive = isActive;
    if (search) {
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } },
      ];
    }

    const skip = (page - 1) * limit;
    const [users, total] = await Promise.all([
      User.find(query).sort('-createdAt').skip(skip).limit(limit),
      User.countDocuments(query),
    ]);

    return {
      users,
      meta: { page: Number(page), limit: Number(limit), total, totalPages: Math.ceil(total / limit) },
    };
  }
}

module.exports = new UserRepository();
