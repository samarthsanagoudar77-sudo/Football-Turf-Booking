
const crypto = require("crypto");
const User = require("../models/User");
const Otp = require("../models/Otp");

// Generate a secure hash of the OTP
const hashOtp = (phone, otp) => {
    return crypto
        .createHmac("sha256", process.env.OTP_SECRET)
        .update(phone + otp)
        .digest("hex");
};

// Request OTP
const requestOtp = async (req, res) => {
    try {
        const { phone } = req.body;

        if (!phone || !/^\+?[0-9]{10,15}$/.test(phone)) {
            return res.status(400).json({
                message: "Enter a valid mobile number"
            });
        }

        // Generate a six-digit OTP
        const otp = crypto.randomInt(100000, 1000000).toString();

        // Hash the OTP before storing it
        const otpHash = hashOtp(phone, otp);

        // Remove previous OTPs for this number
        await Otp.deleteMany({ phone });

        // Store OTP with five-minute expiry
        await Otp.create({
            phone,
            otpHash,
            expiresAt: new Date(Date.now() + 5 * 60 * 1000)
        });

        // Display OTP only during development
        if (process.env.NODE_ENV !== "production") {
            console.log(`Development OTP for ${phone}: ${otp}`);
        }

        return res.status(200).json({
            message: "OTP generated successfully"
        });

    } catch (error) {
        console.error("OTP Request Error:", error);
        return res.status(500).json({
            message: "Could not generate OTP"
        });
    }
};

// Verify OTP
const verifyOtp = async (req, res) => {
    try {
        const { phone, otp, name } = req.body;

        if (!phone || !otp) {
            return res.status(400).json({
                message: "Phone number and OTP are required"
            });
        }

        const otpRecord = await Otp.findOne({ phone });

        if (!otpRecord || otpRecord.expiresAt <= new Date()) {
            return res.status(400).json({
                message: "OTP is invalid or expired"
            });
        }

        const submittedHash = hashOtp(phone, otp);

        if (submittedHash !== otpRecord.otpHash) {
            return res.status(400).json({
                message: "Incorrect OTP"
            });
        }

        let user = await User.findOne({ phone });

        // New customers must provide their name
        if (!user && (!name || !name.trim())) {
            return res.status(400).json({
                message: "Name is required to create an account"
            });
        }

        // Consume OTP after successful validation
        await Otp.deleteMany({ phone });

        // Create account for a new customer
        if (!user) {
            user = await User.create({
                name: name.trim(),
                phone,
                isVerified: true
            });
        }

        return res.status(200).json({
            message: "Mobile number verified successfully",
            user: {
                id: user._id,
                name: user.name,
                phone: user.phone
            }
        });

    } catch (error) {
        console.error("OTP Verification Error:", error);
        return res.status(500).json({
            message: "Could not verify OTP"
        });
    }
};

module.exports = { requestOtp, verifyOtp };
