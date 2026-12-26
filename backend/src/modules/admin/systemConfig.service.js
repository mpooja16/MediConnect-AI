const SystemConfig = require('./systemConfig.model');

class SystemConfigService {
  /**
   * Ensures exactly one config document always exists (creates default on first read).
   * Cached in-process after first load to avoid a DB hit on every single request
   * that needs a config value (e.g., every appointment booking).
   */
  constructor() {
    this._cache = null;
  }

  async get() {
    if (this._cache) return this._cache;

    let config = await SystemConfig.findOne();
    if (!config) {
      config = await SystemConfig.create({});
    }
    this._cache = config;
    return config;
  }

  async update(updates, adminId) {
    let config = await SystemConfig.findOne();
    if (!config) {
      config = await SystemConfig.create({ ...updates, updatedBy: adminId });
    } else {
      Object.assign(config, updates, { updatedBy: adminId });
      await config.save();
    }
    this._cache = config; // invalidate/refresh cache immediately on update
    return config;
  }
}

module.exports = new SystemConfigService();