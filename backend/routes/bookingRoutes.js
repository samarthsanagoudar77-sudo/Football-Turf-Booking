const express = require("express");
const router = express.Router();
const {
  createBooking,
  getAvailability,
  getBookings
} = require("../controllers/bookingController");

router.get("/availability", getAvailability);
router.get("/", getBookings);
router.post("/", createBooking);

module.exports = router;
