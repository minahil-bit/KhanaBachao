const express = require("express");
const profileController = require("../controllers/profileController");
const { protect } = require("../middleware/authMiddleware");

const router = express.Router();

router.get("/", protect, profileController.getProfile);
router.patch("/", protect, profileController.updateProfile);

module.exports = router;
