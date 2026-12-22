const express = require("express");
const bcrypt = require("bcryptjs");
const User = require("../models/User");
const { authMiddleware, signToken } = require("../middleware/auth");

const router = express.Router();

// Self sign-up always creates a Student. Other roles are created by admins (routes/users.js).
router.post("/register", async (req, res) => {
  try {
    const { name, email, password, department } = req.body;
    if (!name || !email || !password || password.length < 8) {
      return res.status(400).json({ message: "Name, email and a password of at least 8 characters are required" });
    }
    if (await User.exists({ email: email.toLowerCase() })) {
      return res.status(409).json({ message: "Email already registered" });
    }
    const user = await User.create({ name, email, department, role: "Student", password: await bcrypt.hash(password, 10) });
    res.status(201).json({ token: signToken(user), user: { id: user._id, name, role: user.role } });
  } catch (error) {
    res.status(500).json({ message: "Server Error" });
  }
});

router.post("/login", async (req, res) => {
  try {
    const { email, password } = req.body;
    const user = await User.findOne({ email: String(email || "").toLowerCase() }).select("+password");
    if (!user || !(await bcrypt.compare(String(password || ""), user.password))) {
      return res.status(401).json({ message: "Invalid email or password" });
    }
    res.json({ token: signToken(user), user: { id: user._id, name: user.name, role: user.role } });
  } catch (error) {
    res.status(500).json({ message: "Server Error" });
  }
});

router.get("/me", authMiddleware, async (req, res) => {
  const user = await User.findById(req.user.id).select("name email role department").lean();
  if (!user) return res.status(404).json({ message: "User not found" });
  res.json(user);
});

module.exports = router;
