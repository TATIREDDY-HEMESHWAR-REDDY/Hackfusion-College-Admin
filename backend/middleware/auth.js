const jwt = require("jsonwebtoken");

const JWT_SECRET = process.env.JWT_SECRET || "dev-only-secret-change-me";

const authMiddleware = (req, res, next) => {
  const header = req.header("Authorization") || "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : header;
  if (!token) return res.status(401).json({ message: "Access Denied" });

  try {
    req.user = jwt.verify(token, JWT_SECRET);
    next();
  } catch (err) {
    res.status(401).json({ message: "Invalid Token" });
  }
};

const roleMiddleware = (roles) => {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return res.status(403).json({ message: "Forbidden: You do not have the required role to perform this action." });
    }
    next();
  };
};

const signToken = (user) =>
  jwt.sign({ id: String(user._id), role: user.role, name: user.name }, JWT_SECRET, { expiresIn: "8h" });

module.exports = { authMiddleware, roleMiddleware, signToken };
