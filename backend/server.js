require("dotenv").config();
const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const app = require("./app");
const User = require("./models/User");

const MONGO_URI = process.env.MONGO_URI || "mongodb://127.0.0.1:27017/college-admin";
const PORT = process.env.PORT || 5000;

// Creates the first SuperAdmin from .env if there isn't one yet.
async function seedSuperAdmin() {
  const { SUPERADMIN_EMAIL, SUPERADMIN_PASSWORD } = process.env;
  if (!SUPERADMIN_EMAIL || !SUPERADMIN_PASSWORD) return;
  if (await User.exists({ role: "SuperAdmin" })) return;
  await User.create({
    name: "Super Admin",
    email: SUPERADMIN_EMAIL,
    password: await bcrypt.hash(SUPERADMIN_PASSWORD, 10),
    role: "SuperAdmin",
  });
  console.log(`Created SuperAdmin ${SUPERADMIN_EMAIL}`);
}

mongoose
  .connect(MONGO_URI)
  .then(async () => {
    console.log("Connected to MongoDB");
    await seedSuperAdmin();
    app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
  })
  .catch((err) => {
    console.error("MongoDB connection error:", err.message);
    process.exit(1);
  });
