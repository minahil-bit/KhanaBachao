const Donation = require("../models/Donation");
const Task = require("../models/Task");
const { usingMongo } = require("../config/db");
const { donations, tasks, id } = require("../data/memoryStore");
const asyncHandler = require("../utils/asyncHandler");

function serializeTask(task) {
  return {
    id: String(task._id),
    donation: task.donation,
    ngo: task.ngo,
    volunteer: task.volunteer,
    status: task.status,
    pickupAddress: task.pickupAddress,
    dropoffAddress: task.dropoffAddress,
    pickupTime: task.pickupTime,
    dropoffTime: task.dropoffTime,
    createdAt: task.createdAt,
    updatedAt: task.updatedAt
  };
}

exports.listTasks = asyncHandler(async (req, res) => {
  if (usingMongo()) {
    const query = {};
    if (req.user.role === "volunteer") query.volunteer = req.user._id;
    if (req.user.role === "ngo") query.ngo = req.user._id;

    const items = await Task.find(query)
      .sort({ createdAt: -1 })
      .populate("donation ngo volunteer", "foodType quantity name role pickupAddress");

    return res.json({ tasks: items.map(serializeTask) });
  }

  let items = [...tasks];
  if (req.user.role === "volunteer") {
    items = items.filter((task) => String(task.volunteer) === String(req.user._id));
  }
  if (req.user.role === "ngo") {
    items = items.filter((task) => String(task.ngo) === String(req.user._id));
  }

  return res.json({ tasks: items.map(serializeTask) });
});

exports.assignTask = asyncHandler(async (req, res) => {
  const { volunteerId, dropoffAddress } = req.body;

  if (!volunteerId) {
    return res.status(400).json({ message: "volunteerId is required." });
  }

  if (usingMongo()) {
    const donation = await Donation.findById(req.params.donationId);
    if (!donation) return res.status(404).json({ message: "Donation not found." });

    donation.assignedVolunteer = volunteerId;
    await donation.save();

    const task = await Task.findOneAndUpdate(
      { donation: donation._id },
      {
        donation: donation._id,
        ngo: req.user._id,
        volunteer: volunteerId,
        pickupAddress: donation.pickupAddress,
        dropoffAddress: dropoffAddress || ""
      },
      { new: true, upsert: true }
    );

    return res.status(201).json({ task: serializeTask(task) });
  }

  const donation = donations.find(
    (item) => String(item._id) === String(req.params.donationId)
  );
  if (!donation) return res.status(404).json({ message: "Donation not found." });

  donation.assignedVolunteer = volunteerId;
  donation.updatedAt = new Date().toISOString();

  let task = tasks.find((item) => String(item.donation) === String(donation._id));
  if (!task) {
    task = {
      _id: id("task"),
      donation: donation._id,
      ngo: req.user._id,
      volunteer: volunteerId,
      status: "accepted",
      pickupAddress: donation.pickupAddress,
      dropoffAddress: dropoffAddress || "",
      pickupTime: "",
      dropoffTime: "",
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
    tasks.unshift(task);
  } else {
    task.volunteer = volunteerId;
    task.dropoffAddress = dropoffAddress || task.dropoffAddress;
    task.updatedAt = new Date().toISOString();
  }

  return res.status(201).json({ task: serializeTask(task) });
});

exports.markPickedUp = asyncHandler(async (req, res) => {
  const time = req.body.pickupTime || new Date().toLocaleTimeString();

  if (usingMongo()) {
    const task = await Task.findByIdAndUpdate(
      req.params.id,
      { status: "picked_up", pickupTime: time },
      { new: true }
    );
    if (!task) return res.status(404).json({ message: "Task not found." });

    await Donation.findByIdAndUpdate(task.donation, { status: "picked_up" });
    return res.json({ task: serializeTask(task) });
  }

  const task = tasks.find((item) => String(item._id) === String(req.params.id));
  if (!task) return res.status(404).json({ message: "Task not found." });

  task.status = "picked_up";
  task.pickupTime = time;
  task.updatedAt = new Date().toISOString();

  const donation = donations.find((item) => String(item._id) === String(task.donation));
  if (donation) {
    donation.status = "picked_up";
    donation.updatedAt = new Date().toISOString();
  }

  return res.json({ task: serializeTask(task) });
});

exports.markDelivered = asyncHandler(async (req, res) => {
  const time = req.body.dropoffTime || new Date().toLocaleTimeString();

  if (usingMongo()) {
    const task = await Task.findByIdAndUpdate(
      req.params.id,
      { status: "delivered", dropoffTime: time },
      { new: true }
    );
    if (!task) return res.status(404).json({ message: "Task not found." });

    await Donation.findByIdAndUpdate(task.donation, { status: "delivered" });
    return res.json({ task: serializeTask(task) });
  }

  const task = tasks.find((item) => String(item._id) === String(req.params.id));
  if (!task) return res.status(404).json({ message: "Task not found." });

  task.status = "delivered";
  task.dropoffTime = time;
  task.updatedAt = new Date().toISOString();

  const donation = donations.find((item) => String(item._id) === String(task.donation));
  if (donation) {
    donation.status = "delivered";
    donation.updatedAt = new Date().toISOString();
  }

  return res.json({ task: serializeTask(task) });
});
