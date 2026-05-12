const express = require("express");
const donationController = require("../controllers/donationController");
const upload = require("../middleware/uploadMiddleware");
const { protect, permit } = require("../middleware/authMiddleware");

const router = express.Router();

router.get("/", donationController.listDonations);
router.get("/:id", donationController.getDonation);
router.post(
  "/",
  protect,
  permit("donor"),
  upload.array("photos", 5),
  donationController.createDonation
);
router.patch("/:id", protect, permit("donor"), donationController.updateDonation);
router.patch("/:id/accept", protect, permit("ngo"), donationController.acceptDonation);
router.patch("/:id/status", protect, donationController.updateDonationStatus);
router.delete("/:id", protect, permit("donor"), donationController.deleteDonation);

module.exports = router;
