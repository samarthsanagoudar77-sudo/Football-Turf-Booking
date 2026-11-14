const mongoose = require("mongoose");
const Booking = require("../models/Booking");
const User = require("../models/User");

const isValidDateString = (value) =>
  typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value) &&
  !Number.isNaN(new Date(`${value}T00:00:00.000Z`).getTime()) &&
  new Date(`${value}T00:00:00.000Z`).toISOString().slice(0, 10) === value;

const createBooking = async (req, res) => {
  try {
    const { userId, bookingDate, startTime, duration } = req.body;

    if (!userId || !bookingDate || startTime === undefined || duration === undefined) {
      return res.status(400).json({ message: "Please provide all booking details." });
    }

    if (!mongoose.Types.ObjectId.isValid(userId)) {
      return res.status(400).json({ message: "Invalid user account." });
    }

    if (!isValidDateString(bookingDate)) {
      return res.status(400).json({ message: "Please select a valid booking date." });
    }

    const start = Number(startTime);
    const hours = Number(duration);
    const end = start + hours;

    if (!Number.isInteger(start) || start < 6 || start > 21) {
      return res.status(400).json({ message: "Starting time must be between 6 AM and 9 PM." });
    }

    if (![1, 2, 3].includes(hours) || end > 22) {
      return res.status(400).json({ message: "Choose a valid duration between 1 and 3 hours within operating hours." });
    }

    const selectedDate = new Date(`${bookingDate}T00:00:00.000Z`);
    const today = new Date();
    const todayLocal = new Date(today.getFullYear(), today.getMonth(), today.getDate());
    const requestedLocal = new Date(`${bookingDate}T00:00:00`);
    if (requestedLocal < todayLocal) {
      return res.status(400).json({ message: "You cannot book a date in the past." });
    }

    const user = await User.findById(userId);
    if (!user || !user.isVerified) {
      return res.status(401).json({ message: "Please log in with a verified account before booking." });
    }

    const existingBooking = await Booking.findOne({
      bookingDate: selectedDate,
      bookingStatus: "Confirmed",
      startTime: { $lt: end },
      endTime: { $gt: start }
    });

    if (existingBooking) {
      return res.status(409).json({
        message: "This slot has just been booked. Please choose another available time."
      });
    }

    const booking = await Booking.create({
      user: userId,
      bookingDate: selectedDate,
      startTime: start,
      duration: hours,
      endTime: end,
      paymentMethod: "Cash",
      paymentStatus: "Pending",
      bookingStatus: "Confirmed"
    });

    return res.status(201).json({
      message: "Booking confirmed successfully!",
      booking
    });
  } catch (error) {
    console.error("Create booking error:", error);
    return res.status(500).json({ message: "Server error while creating booking." });
  }
};

const getAvailability = async (req, res) => {
  try {
    const { date, duration } = req.query;

    if (!isValidDateString(date)) {
      return res.status(400).json({ message: "Provide a valid date in YYYY-MM-DD format." });
    }

    const hours = Number(duration);
    if (![1, 2, 3].includes(hours)) {
      return res.status(400).json({ message: "Duration must be 1, 2 or 3 hours." });
    }

    const selectedDate = new Date(`${date}T00:00:00.000Z`);
    const bookings = await Booking.find({
      bookingDate: selectedDate,
      bookingStatus: "Confirmed"
    }).select("startTime endTime -_id").lean();

    return res.status(200).json({
      date,
      duration: hours,
      bookings
    });
  } catch (error) {
    console.error("Get availability error:", error);
    return res.status(500).json({ message: "Server error while checking availability." });
  }
};

const getBookings = async (req, res) => {
  try {
    const bookings = await Booking.find()
      .populate("user", "name phone")
      .sort({ bookingDate: 1, startTime: 1 });

    return res.status(200).json({ bookings });
  } catch (error) {
    console.error("Get bookings error:", error);
    return res.status(500).json({ message: "Server error while fetching bookings." });
  }
};

module.exports = { createBooking, getAvailability, getBookings };
