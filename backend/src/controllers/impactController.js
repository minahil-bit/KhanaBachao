const Donation = require("../models/Donation");
const User = require("../models/User");
const { usingMongo } = require("../config/db");
const { donations, users } = require("../data/memoryStore");
const asyncHandler = require("../utils/asyncHandler");

function buildWeeklySeries(items) {
  const days = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
  return days.map((day, index) => ({
    day,
    meals: items
      .filter((_, itemIndex) => itemIndex % 7 === index)
      .reduce((sum, donation) => sum + Number(donation.quantity || 0), 0)
  }));
}

exports.getImpact = asyncHandler(async (req, res) => {
  const items = usingMongo() ? await Donation.find({}) : donations;
  const deliveredOrActive = items.filter((item) =>
    ["accepted", "picked_up", "delivered"].includes(item.status)
  );
  const totalMeals = deliveredOrActive.reduce(
    (sum, donation) => sum + Number(donation.quantity || 0),
    0
  );
  const ngoCount = usingMongo()
    ? await User.countDocuments({ role: "ngo" })
    : users.filter((user) => user.role === "ngo").length;

  return res.json({
    impact: {
      mealsSaved: totalMeals,
      foodRescuedKg: Math.round(totalMeals * 0.35),
      ngosHelped: ngoCount,
      co2PreventedKg: Math.round(totalMeals * 4.5),
      donationsCompleted: items.filter((item) => item.status === "delivered").length,
      weeklySeries: buildWeeklySeries(items)
    }
  });
});
