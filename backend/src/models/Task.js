const mongoose = require("mongoose");

const taskSchema = new mongoose.Schema(
  {
    donation: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Donation",
      required: true
    },
    ngo: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    volunteer: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    status: {
      type: String,
      enum: ["accepted", "picked_up", "delivered", "cancelled"],
      default: "accepted"
    },
    pickupAddress: { type: String, required: true },
    dropoffAddress: { type: String, default: "" },
    pickupTime: String,
    dropoffTime: String
  },
  { timestamps: true }
);

module.exports = mongoose.model("Task", taskSchema);
