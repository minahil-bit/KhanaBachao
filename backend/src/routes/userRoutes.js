const express = require("express");
const userController = require("../controllers/userController");
const { protect } = require("../middleware/authMiddleware");

const router = express.Router();

router.get("/", protect, userController.listUsers);
router.get("/:id", protect, userController.getUser);

module.exports = router;
