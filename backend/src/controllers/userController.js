const User = require("../models/User");
const { users } = require("../data/memoryStore");
const { usingMongo } = require("../config/db");
const { publicUser } = require("../utils/auth");
const asyncHandler = require("../utils/asyncHandler");

exports.listUsers = asyncHandler(async (req, res) => {
  const { role } = req.query;

  if (usingMongo()) {
    const query = role ? { role } : {};
    const items = await User.find(query).sort({ createdAt: -1 });
    return res.json({ users: items.map(publicUser) });
  }

  let items = [...users];
  if (role) {
    items = items.filter((user) => user.role === role);
  }

  return res.json({ users: items.map(publicUser) });
});

exports.getUser = asyncHandler(async (req, res) => {
  if (usingMongo()) {
    const user = await User.findById(req.params.id);
    if (!user) return res.status(404).json({ message: "User not found." });
    return res.json({ user: publicUser(user) });
  }

  const user = users.find((item) => String(item._id) === String(req.params.id));
  if (!user) return res.status(404).json({ message: "User not found." });

  return res.json({ user: publicUser(user) });
});
