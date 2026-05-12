const Donation = require("../models/Donation");
const Task = require("../models/Task");
const Notification = require("../models/Notification");
const { cloudinary } = require("../config/cloudinary");
const { usingMongo } = require("../config/db");
const { donations, tasks, notifications, users, id } = require("../data/memoryStore");
const asyncHandler = require("../utils/asyncHandler");

const allowedStatuses = ["posted", "accepted", "picked_up", "delivered", "cancelled"];

function userSummary(userId) {
  const user = users.find((item) => String(item._id) === String(userId));
  if (!user) return null;
  return {
    id: String(user._id),
    name: user.name,
    role: user.role,
    city: user.city,
    verificationStatus: user.verificationStatus
  };
}

function serializeMemoryDonation(donation) {
  return {
    id: String(donation._id),
    foodType: donation.foodType,
    quantity: donation.quantity,
    cookedTime: donation.cookedTime,
    safeUntil: donation.safeUntil,
    pickupAddress: donation.pickupAddress,
    notes: donation.notes,
    photos: donation.photos,
    status: donation.status,
    location: donation.location,
    donor: userSummary(donation.donor),
    acceptedBy: userSummary(donation.acceptedBy),
    assignedVolunteer: userSummary(donation.assignedVolunteer),
    createdAt: donation.createdAt,
    updatedAt: donation.updatedAt
  };
}

function serializeMongoDonation(donation) {
  return {
    id: String(donation._id),
    foodType: donation.foodType,
    quantity: donation.quantity,
    cookedTime: donation.cookedTime,
    safeUntil: donation.safeUntil,
    pickupAddress: donation.pickupAddress,
    notes: donation.notes,
    photos: donation.photos,
    status: donation.status,
    location: donation.location,
    donor: donation.donor,
    acceptedBy: donation.acceptedBy,
    assignedVolunteer: donation.assignedVolunteer,
    createdAt: donation.createdAt,
    updatedAt: donation.updatedAt
  };
}

async function getPhotoUrls(req) {
  const bodyPhotos = Array.isArray(req.body.photos) ? req.body.photos : [];

  if (!req.files || req.files.length === 0) {
    return bodyPhotos;
  }

  if (!process.env.CLOUDINARY_CLOUD_NAME) {
    return req.files.map((file) => `pending-upload://${file.originalname}`);
  }

  const uploads = await Promise.all(
    req.files.map((file) => {
      const base64 = `data:${file.mimetype};base64,${file.buffer.toString("base64")}`;
      return cloudinary.uploader.upload(base64, {
        folder: "khana-bachao/donations"
      });
    })
  );

  return [...bodyPhotos, ...uploads.map((item) => item.secure_url)];
}

exports.createDonation = asyncHandler(async (req, res) => {
  const { foodType, quantity, cookedTime, safeUntil, pickupAddress, notes, lat, lng } =
    req.body;

  if (!foodType || !quantity || !cookedTime || !safeUntil || !pickupAddress) {
    return res.status(400).json({
      message: "foodType, quantity, cookedTime, safeUntil and pickupAddress are required."
    });
  }

  const photos = await getPhotoUrls(req);

  if (usingMongo()) {
    const donation = await Donation.create({
      donor: req.user._id,
      foodType,
      quantity,
      cookedTime,
      safeUntil,
      pickupAddress,
      notes,
      photos,
      location: {
        lat: lat ? Number(lat) : undefined,
        lng: lng ? Number(lng) : undefined
      }
    });

    const populated = await Donation.findById(donation._id).populate(
      "donor acceptedBy assignedVolunteer",
      "name role city verificationStatus"
    );
    return res.status(201).json({ donation: serializeMongoDonation(populated) });
  }

  const donation = {
    _id: id("donation"),
    donor: req.user._id,
    acceptedBy: null,
    assignedVolunteer: null,
    foodType,
    quantity: Number(quantity),
    cookedTime,
    safeUntil,
    pickupAddress,
    notes: notes || "",
    photos,
    status: "posted",
    location: {
      lat: lat ? Number(lat) : undefined,
      lng: lng ? Number(lng) : undefined
    },
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  };
  donations.unshift(donation);

  return res.status(201).json({ donation: serializeMemoryDonation(donation) });
});

exports.listDonations = asyncHandler(async (req, res) => {
  const { status, mine } = req.query;

  if (usingMongo()) {
    const query = {};
    if (status) query.status = status;
    if (mine === "true" && req.user) query.donor = req.user._id;

    const items = await Donation.find(query)
      .sort({ createdAt: -1 })
      .populate("donor acceptedBy assignedVolunteer", "name role city verificationStatus");

    return res.json({ donations: items.map(serializeMongoDonation) });
  }

  let items = [...donations];
  if (status) items = items.filter((item) => item.status === status);
  if (mine === "true" && req.user) {
    items = items.filter((item) => String(item.donor) === String(req.user._id));
  }

  return res.json({ donations: items.map(serializeMemoryDonation) });
});

exports.getDonation = asyncHandler(async (req, res) => {
  if (usingMongo()) {
    const donation = await Donation.findById(req.params.id).populate(
      "donor acceptedBy assignedVolunteer",
      "name role city verificationStatus"
    );
    if (!donation) return res.status(404).json({ message: "Donation not found." });

    return res.json({ donation: serializeMongoDonation(donation) });
  }

  const donation = donations.find((item) => String(item._id) === String(req.params.id));
  if (!donation) return res.status(404).json({ message: "Donation not found." });

  return res.json({ donation: serializeMemoryDonation(donation) });
});

exports.acceptDonation = asyncHandler(async (req, res) => {
  const donationId = req.params.id;

  if (usingMongo()) {
    const donation = await Donation.findById(donationId);
    if (!donation) return res.status(404).json({ message: "Donation not found." });
    if (donation.status !== "posted") {
      return res.status(409).json({ message: "Donation is not available." });
    }

    donation.status = "accepted";
    donation.acceptedBy = req.user._id;
    await donation.save();

    const task = await Task.create({
      donation: donation._id,
      ngo: req.user._id,
      volunteer: req.body.volunteerId || undefined,
      pickupAddress: donation.pickupAddress,
      dropoffAddress: req.body.dropoffAddress || ""
    });

    await Notification.create({
      user: donation.donor,
      title: "Donation accepted",
      message: `${req.user.name} accepted your ${donation.foodType} donation.`
    });

    const populated = await Donation.findById(donation._id).populate(
      "donor acceptedBy assignedVolunteer",
      "name role city verificationStatus"
    );
    return res.json({
      donation: serializeMongoDonation(populated),
      task: {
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
      }
    });
  }

  const donation = donations.find((item) => String(item._id) === String(donationId));
  if (!donation) return res.status(404).json({ message: "Donation not found." });
  if (donation.status !== "posted") {
    return res.status(409).json({ message: "Donation is not available." });
  }

  donation.status = "accepted";
  donation.acceptedBy = req.user._id;
  donation.updatedAt = new Date().toISOString();

  const task = {
    _id: id("task"),
    donation: donation._id,
    ngo: req.user._id,
    volunteer: req.body.volunteerId || null,
    status: "accepted",
    pickupAddress: donation.pickupAddress,
    dropoffAddress: req.body.dropoffAddress || "",
    pickupTime: "",
    dropoffTime: "",
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  };
  tasks.unshift(task);

  notifications.unshift({
    _id: id("notification"),
    user: donation.donor,
    title: "Donation accepted",
    message: `${req.user.name} accepted your ${donation.foodType} donation.`,
    read: false,
    createdAt: new Date().toISOString()
  });

  return res.json({
    donation: serializeMemoryDonation(donation),
    task: {
      ...task,
      id: task._id
    }
  });
});

exports.updateDonationStatus = asyncHandler(async (req, res) => {
  const { status } = req.body;

  if (!allowedStatuses.includes(status)) {
    return res.status(400).json({ message: "Invalid donation status." });
  }

  if (usingMongo()) {
    const donation = await Donation.findByIdAndUpdate(
      req.params.id,
      { status },
      { new: true }
    ).populate("donor acceptedBy assignedVolunteer", "name role city verificationStatus");

    if (!donation) return res.status(404).json({ message: "Donation not found." });
    return res.json({ donation: serializeMongoDonation(donation) });
  }

  const donation = donations.find((item) => String(item._id) === String(req.params.id));
  if (!donation) return res.status(404).json({ message: "Donation not found." });

  donation.status = status;
  donation.updatedAt = new Date().toISOString();

  return res.json({ donation: serializeMemoryDonation(donation) });
});

exports.updateDonation = asyncHandler(async (req, res) => {
  const allowed = [
    "foodType",
    "quantity",
    "cookedTime",
    "safeUntil",
    "pickupAddress",
    "notes",
    "photos"
  ];
  const updates = {};

  allowed.forEach((field) => {
    if (req.body[field] !== undefined) {
      updates[field] = field === "quantity" ? Number(req.body[field]) : req.body[field];
    }
  });

  if (req.body.lat !== undefined || req.body.lng !== undefined) {
    updates.location = {
      lat: req.body.lat !== undefined ? Number(req.body.lat) : undefined,
      lng: req.body.lng !== undefined ? Number(req.body.lng) : undefined
    };
  }

  if (Object.keys(updates).length === 0) {
    return res.status(400).json({ message: "No donation fields provided." });
  }

  if (usingMongo()) {
    const donation = await Donation.findById(req.params.id);
    if (!donation) return res.status(404).json({ message: "Donation not found." });
    if (String(donation.donor) !== String(req.user._id)) {
      return res.status(403).json({ message: "Only the donor can edit this donation." });
    }
    if (!["posted", "accepted"].includes(donation.status)) {
      return res.status(409).json({ message: "Delivered or picked-up donations cannot be edited." });
    }

    Object.assign(donation, updates);
    await donation.save();

    const populated = await Donation.findById(donation._id).populate(
      "donor acceptedBy assignedVolunteer",
      "name role city verificationStatus"
    );
    return res.json({ donation: serializeMongoDonation(populated) });
  }

  const donation = donations.find((item) => String(item._id) === String(req.params.id));
  if (!donation) return res.status(404).json({ message: "Donation not found." });
  if (String(donation.donor) !== String(req.user._id)) {
    return res.status(403).json({ message: "Only the donor can edit this donation." });
  }
  if (!["posted", "accepted"].includes(donation.status)) {
    return res.status(409).json({ message: "Delivered or picked-up donations cannot be edited." });
  }

  Object.assign(donation, updates);
  donation.updatedAt = new Date().toISOString();

  return res.json({ donation: serializeMemoryDonation(donation) });
});

exports.deleteDonation = asyncHandler(async (req, res) => {
  if (usingMongo()) {
    const donation = await Donation.findById(req.params.id);
    if (!donation) return res.status(404).json({ message: "Donation not found." });
    if (String(donation.donor) !== String(req.user._id)) {
      return res.status(403).json({ message: "Only the donor can delete this donation." });
    }
    if (donation.status !== "posted") {
      return res.status(409).json({ message: "Only posted donations can be deleted." });
    }

    await Task.deleteMany({ donation: donation._id });
    await donation.deleteOne();
    return res.json({ message: "Donation deleted." });
  }

  const index = donations.findIndex((item) => String(item._id) === String(req.params.id));
  if (index === -1) return res.status(404).json({ message: "Donation not found." });

  const donation = donations[index];
  if (String(donation.donor) !== String(req.user._id)) {
    return res.status(403).json({ message: "Only the donor can delete this donation." });
  }
  if (donation.status !== "posted") {
    return res.status(409).json({ message: "Only posted donations can be deleted." });
  }

  donations.splice(index, 1);
  for (let taskIndex = tasks.length - 1; taskIndex >= 0; taskIndex -= 1) {
    if (String(tasks[taskIndex].donation) === String(donation._id)) {
      tasks.splice(taskIndex, 1);
    }
  }

  return res.json({ message: "Donation deleted." });
});
