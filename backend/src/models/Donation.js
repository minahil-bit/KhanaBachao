const mongoose = require("mongoose");

const donationSchema = new mongoose.Schema(
  {
    donor: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    acceptedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    assignedVolunteer: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    foodType: { type: String, required: true, trim: true },
    quantity: { type: Number, required: true, min: 1 },
    cookedTime: { type: Date, required: true },
    safeUntil: { type: Date, required: true },
    pickupAddress: { type: String, required: true, trim: true },
    notes: { type: String, default: "" },
    photos: [{ type: String }],
    status: {
      type: String,
      enum: ["posted", "accepted", "picked_up", "delivered", "cancelled"],
      default: "posted"
    },
    location: {
      lat: Number,
      lng: Number
    }
  },
  { timestamps: true }
);

module.exports = mongoose.model("Donation", donationSchema);
