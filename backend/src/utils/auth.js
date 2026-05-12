const jwt = require("jsonwebtoken");

function signToken(user) {
  return jwt.sign(
    {
      id: String(user._id),
      role: user.role
    },
    process.env.JWT_SECRET || "dev_secret",
    { expiresIn: "7d" }
  );
}

function publicUser(user) {
  if (!user) return null;
  return {
    id: String(user._id),
    name: user.name,
    phone: user.phone,
    role: user.role,
    city: user.city,
    verificationStatus: user.verificationStatus
  };
}

module.exports = {
  signToken,
  publicUser
};
