
const express = require("express");
const router = express.Router();

const {
    requestOtp,
    verifyOtp
} = require("../controllers/authController");

// Request OTP
router.post("/request-otp", requestOtp);

// Verify OTP
router.post("/verify-otp", verifyOtp);

module.exports = router;
