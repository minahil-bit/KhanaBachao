const bcrypt = require("bcryptjs");

let counter = 1000;

function id(prefix) {
  counter += 1;
  return `${prefix}_${counter}`;
}

const donorId = "user_donor_demo";
const ngoId = "user_ngo_demo";
const volunteerId = "user_volunteer_demo";

const users = [
  {
    _id: donorId,
    name: "Ahmed Raza",
    phone: "+923001111111",
    passwordHash: bcrypt.hashSync("password123", 10),
    role: "donor",
    city: "Lahore",
    verificationStatus: "verified",
    createdAt: new Date().toISOString()
  },
  {
    _id: ngoId,
    name: "Edhi Shelter Home",
    phone: "+923002222222",
    passwordHash: bcrypt.hashSync("password123", 10),
    role: "ngo",
    city: "Lahore",
    verificationStatus: "verified",
    createdAt: new Date().toISOString()
  },
  {
    _id: volunteerId,
    name: "Sana Malik",
    phone: "+923003333333",
    passwordHash: bcrypt.hashSync("password123", 10),
    role: "volunteer",
    city: "Lahore",
    verificationStatus: "verified",
    createdAt: new Date().toISOString()
  }
];

const donations = [
  {
    _id: "donation_biryani_demo",
    donor: donorId,
    acceptedBy: ngoId,
    assignedVolunteer: volunteerId,
    foodType: "Biryani",
    quantity: 120,
    cookedTime: new Date().toISOString(),
    safeUntil: new Date(Date.now() + 6 * 60 * 60 * 1000).toISOString(),
    pickupAddress: "Royal Garden Hall, Bahria Town, Lahore",
    notes: "Food is fresh and properly packed.",
    photos: [
      "https://images.unsplash.com/photo-1631515243349-e0cb75fb8d3a?auto=format&fit=crop&w=900&q=80"
    ],
    status: "picked_up",
    location: { lat: 31.4697, lng: 74.2728 },
    createdAt: new Date(Date.now() - 45 * 60 * 1000).toISOString(),
    updatedAt: new Date().toISOString()
  },
  {
    _id: "donation_chicken_demo",
    donor: donorId,
    acceptedBy: null,
    assignedVolunteer: null,
    foodType: "Chicken Karahi",
    quantity: 80,
    cookedTime: new Date().toISOString(),
    safeUntil: new Date(Date.now() + 4 * 60 * 60 * 1000).toISOString(),
    pickupAddress: "Gulberg, Lahore",
    notes: "Packed in disposable containers.",
    photos: [
      "https://images.unsplash.com/photo-1585937421612-70a008356fbe?auto=format&fit=crop&w=900&q=80"
    ],
    status: "posted",
    location: { lat: 31.5204, lng: 74.3587 },
    createdAt: new Date(Date.now() - 28 * 60 * 1000).toISOString(),
    updatedAt: new Date().toISOString()
  },
  {
    _id: "donation_rice_demo",
    donor: donorId,
    acceptedBy: ngoId,
    assignedVolunteer: null,
    foodType: "Mixed Rice",
    quantity: 60,
    cookedTime: new Date().toISOString(),
    safeUntil: new Date(Date.now() + 3 * 60 * 60 * 1000).toISOString(),
    pickupAddress: "Model Town, Lahore",
    notes: "Safe for same-day distribution.",
    photos: [
      "https://images.unsplash.com/photo-1596797038530-2c107229654b?auto=format&fit=crop&w=900&q=80"
    ],
    status: "accepted",
    location: { lat: 31.4806, lng: 74.3239 },
    createdAt: new Date(Date.now() - 12 * 60 * 1000).toISOString(),
    updatedAt: new Date().toISOString()
  }
];

const tasks = [
  {
    _id: "task_biryani_demo",
    donation: "donation_biryani_demo",
    ngo: ngoId,
    volunteer: volunteerId,
    status: "picked_up",
    pickupAddress: "Royal Garden Hall",
    dropoffAddress: "Edhi Shelter Home",
    pickupTime: "04:15 PM",
    dropoffTime: "04:45 PM",
    createdAt: new Date(Date.now() - 30 * 60 * 1000).toISOString(),
    updatedAt: new Date().toISOString()
  }
];

const notifications = [
  {
    _id: "notification_demo_1",
    user: donorId,
    title: "Donation accepted",
    message: "Edhi Shelter Home accepted your Biryani donation.",
    read: false,
    createdAt: new Date(Date.now() - 15 * 60 * 1000).toISOString()
  }
];

module.exports = {
  id,
  users,
  donations,
  tasks,
  notifications
};
