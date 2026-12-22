const mongoose = require("mongoose");

const ROLES = ["SuperAdmin", "Admin", "Faculty", "Student", "Staff"];

const userSchema = new mongoose.Schema({
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  password: { type: String, required: true, select: false }, // bcrypt hash, never returned by default
  role: {
    type: String,
    enum: ROLES,
    required: true,
    default: "Student"
  },
  department: { type: String }
}, { timestamps: true });

userSchema.index({ role: 1, department: 1 }); // user listing filters by role/department

module.exports = mongoose.model("User", userSchema);
module.exports.ROLES = ROLES;
