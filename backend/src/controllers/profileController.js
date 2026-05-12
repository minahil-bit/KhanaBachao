const Donation = require("../models/Donation");
const User = require("../models/User");
const { usingMongo } = require("../config/db");
const { donations, tasks } = require("../data/memoryStore");
const { publicUser } = require("../utils/auth");
const asyncHandler = require("../utils/asyncHandler");

exports.getProfile = asyncHandler(async (req, res) => {
  if (usingMongo()) {
    const userDonations = await Donation.find({ donor: req.user._id });
    const mealsSaved = userDonations.reduce(
      (sum, donation) => sum + Number(donation.quantity || 0),
      0
    );

    return res.json({
      user: publicUser(req.user),
      stats: {
        donations: userDonations.length,
        mealsSaved,
        tasks: 0
      }
    });
  }

  const userDonations = donations.filter(
    (donation) => String(donation.donor) === String(req.user._id)
  );
  const userTasks = tasks.filter(
    (task) => String(task.volunteer) === String(req.user._id)
  );
  const mealsSaved = userDonations.reduce(
    (sum, donation) => sum + Number(donation.quantity || 0),
    0
  );

  return res.json({
    user: publicUser(req.user),
    stats: {
      donations: userDonations.length,
      mealsSaved,
      tasks: userTasks.length
    }
  });
});

exports.updateProfile = asyncHandler(async (req, res) => {
  const allowed = ["name", "city", "phone"];
  const updates = {};

  allowed.forEach((field) => {
    if (req.body[field] !== undefined) {
      updates[field] = req.body[field];
    }
  });

  if (Object.keys(updates).length === 0) {
    return res.status(400).json({ message: "No profile fields provided." });
  }

  if (usingMongo()) {
    const user = await User.findByIdAndUpdate(req.user._id, updates, {
      new: true,
      runValidators: true
    });
    return res.json({ user: publicUser(user) });
  }

  Object.assign(req.user, updates);
  req.user.updatedAt = new Date().toISOString();

  return res.json({ user: publicUser(req.user) });
});
