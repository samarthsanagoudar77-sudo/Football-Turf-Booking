
const mongoose = require("mongoose");

const bookingSchema = new mongoose.Schema(
    {
        user: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true
        },

        bookingDate: {
            type: Date,
            required: true
        },

        startTime: {
            type: Number,
            required: true,
            min: 6,
            max: 21
        },

        duration: {
            type: Number,
            required: true,
            enum: [1, 2, 3]
        },

        endTime: {
            type: Number,
            required: true
        },

        paymentMethod: {
            type: String,
            enum: ["Cash"],
            default: "Cash"
        },

        paymentStatus: {
            type: String,
            enum: ["Pending", "Paid"],
            default: "Pending"
        },

        bookingStatus: {
            type: String,
            enum: ["Confirmed", "Cancelled"],
            default: "Confirmed"
        }
    },
    {
        timestamps: true
    }
);

const Booking = mongoose.model("Booking", bookingSchema);

module.exports = Booking;
