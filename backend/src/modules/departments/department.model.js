const mongoose = require('mongoose');

const departmentSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    description: {
      type: String,
      maxlength: 500,
    },
    headDoctor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User', // references a doctor
      default: null,
    },
    icon: { type: String, default: null }, // for UI display
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Department', departmentSchema);

