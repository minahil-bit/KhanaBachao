const express = require("express");
const taskController = require("../controllers/taskController");
const { protect, permit } = require("../middleware/authMiddleware");

const router = express.Router();

router.get("/", protect, taskController.listTasks);
router.post(
  "/:donationId/assign",
  protect,
  permit("ngo"),
  taskController.assignTask
);
router.patch("/:id/pickup", protect, permit("volunteer", "ngo"), taskController.markPickedUp);
router.patch(
  "/:id/deliver",
  protect,
  permit("volunteer", "ngo"),
  taskController.markDelivered
);

module.exports = router;
