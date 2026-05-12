const Notification = require("../models/Notification");
const { usingMongo } = require("../config/db");
const { notifications } = require("../data/memoryStore");
const asyncHandler = require("../utils/asyncHandler");

exports.listNotifications = asyncHandler(async (req, res) => {
  if (usingMongo()) {
    const items = await Notification.find({ user: req.user._id }).sort({ createdAt: -1 });
    return res.json({ notifications: items });
  }

  const items = notifications.filter(
    (notification) => String(notification.user) === String(req.user._id)
  );
  return res.json({ notifications: items });
});

exports.markRead = asyncHandler(async (req, res) => {
  if (usingMongo()) {
    const notification = await Notification.findByIdAndUpdate(
      req.params.id,
      { read: true },
      { new: true }
    );
    if (!notification) return res.status(404).json({ message: "Notification not found." });
    return res.json({ notification });
  }

  const notification = notifications.find(
    (item) => String(item._id) === String(req.params.id)
  );
  if (!notification) return res.status(404).json({ message: "Notification not found." });

  notification.read = true;
  return res.json({ notification });
});

exports.markAllRead = asyncHandler(async (req, res) => {
  if (usingMongo()) {
    await Notification.updateMany({ user: req.user._id }, { read: true });
    const items = await Notification.find({ user: req.user._id }).sort({ createdAt: -1 });
    return res.json({ notifications: items });
  }

  const items = notifications.filter(
    (notification) => String(notification.user) === String(req.user._id)
  );
  items.forEach((notification) => {
    notification.read = true;
  });

  return res.json({ notifications: items });
});
