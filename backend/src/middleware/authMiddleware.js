const jwt = require("jsonwebtoken");
const User = require("../models/User");
const { users } = require("../data/memoryStore");
const { usingMongo } = require("../config/db");

async function protect(req, res, next) {
  const header = req.headers.authorization || "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : null;

  if (!token) {
    return res.status(401).json({ message: "Authentication token required." });
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET || "dev_secret");
    const user = usingMongo()
      ? await User.findById(decoded.id)
      : users.find((item) => String(item._id) === String(decoded.id));

    if (!user) {
      return res.status(401).json({ message: "User no longer exists." });
    }

    req.user = user;
    next();
  } catch (error) {
    return res.status(401).json({ message: "Invalid or expired token." });
  }
}

function permit(...roles) {
  return (req, res, next) => {
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({ message: "You do not have permission." });
    }

    next();
  };
}

module.exports = {
  protect,
  permit
};
