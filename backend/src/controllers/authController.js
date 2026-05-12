const bcrypt = require("bcryptjs");
const User = require("../models/User");
const { users, id } = require("../data/memoryStore");
const { usingMongo } = require("../config/db");
const { publicUser, signToken } = require("../utils/auth");
const asyncHandler = require("../utils/asyncHandler");

const validRoles = ["donor", "ngo", "volunteer"];

exports.register = asyncHandler(async (req, res) => {
  const { name, phone, password, role, city } = req.body;

  if (!name || !phone || !password || !role) {
    return res.status(400).json({ message: "Name, phone, password and role are required." });
  }

  if (!validRoles.includes(role)) {
    return res.status(400).json({ message: "Role must be donor, ngo, or volunteer." });
  }

  const passwordHash = await bcrypt.hash(password, 10);

  if (usingMongo()) {
    const exists = await User.findOne({ phone });
    if (exists) return res.status(409).json({ message: "Phone already registered." });

    const user = await User.create({ name, phone, passwordHash, role, city });
    return res.status(201).json({ token: signToken(user), user: publicUser(user) });
  }

  const exists = users.find((user) => user.phone === phone);
  if (exists) return res.status(409).json({ message: "Phone already registered." });

  const user = {
    _id: id("user"),
    name,
    phone,
    passwordHash,
    role,
    city: city || "Lahore",
    verificationStatus: "pending",
    createdAt: new Date().toISOString()
  };
  users.push(user);

  return res.status(201).json({ token: signToken(user), user: publicUser(user) });
});

exports.login = asyncHandler(async (req, res) => {
  const { phone, password } = req.body;

  if (!phone || !password) {
    return res.status(400).json({ message: "Phone and password are required." });
  }

  const user = usingMongo()
    ? await User.findOne({ phone })
    : users.find((item) => item.phone === phone);

  if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
    return res.status(401).json({ message: "Invalid phone or password." });
  }

  return res.json({ token: signToken(user), user: publicUser(user) });
});

exports.me = asyncHandler(async (req, res) => {
  return res.json({ user: publicUser(req.user) });
});

exports.logout = asyncHandler(async (req, res) => {
  return res.json({
    message: "Logged out. Remove the token from the client to complete logout."
  });
});
