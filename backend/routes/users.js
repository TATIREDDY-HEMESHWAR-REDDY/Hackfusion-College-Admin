const express = require("express");
const bcrypt = require("bcryptjs");
const User = require("../models/User");
const { authMiddleware, roleMiddleware } = require("../middleware/auth");

const router = express.Router();

// Which roles each role may create.
const CAN_CREATE = {
  SuperAdmin: ["Admin", "Faculty", "Staff", "Student"],
  Admin: ["Faculty", "Staff", "Student"],
};

router.use(authMiddleware, roleMiddleware(["SuperAdmin", "Admin"]));

router.post("/", async (req, res) => {
  try {
    const { name, email, password, role, department } = req.body;
    if (!CAN_CREATE[req.user.role].includes(role)) {
      return res.status(403).json({ message: `${req.user.role} cannot create ${role} accounts` });
    }
    if (!name || !email || !password || password.length < 8) {
      return res.status(400).json({ message: "Name, email and a password of at least 8 characters are required" });
    }
    if (await User.exists({ email: email.toLowerCase() })) {
      return res.status(409).json({ message: "Email already registered" });
    }
    const user = await User.create({ name, email, role, department, password: await bcrypt.hash(password, 10) });
    res.status(201).json({ id: user._id, name, email: user.email, role, department });
  } catch (error) {
    res.status(500).json({ message: "Server Error" });
  }
});

// Lean, projected read: no password field, no Mongoose documents.
router.get("/", async (req, res) => {
  const filter = {};
  if (req.query.role) filter.role = req.query.role;
  if (req.query.department) filter.department = req.query.department;
  const users = await User.find(filter).select("name email role department").sort({ name: 1 }).lean();
  res.json(users);
});

module.exports = router;
