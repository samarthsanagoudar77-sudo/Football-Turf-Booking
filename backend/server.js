const express = require("express");
const cors = require("cors");
require("dotenv").config();

const { initDatabase } = require("./config/db");
const authRoutes = require("./routes/authRoutes");
const bookingRoutes = require("./routes/bookingRoutes");

const app = express();

// Middleware
app.use(cors());
app.use(express.json());

// API routes
app.use("/api/auth", authRoutes);
app.use("/api/bookings", bookingRoutes);

// Home route
app.get("/", (req, res) => {
  res.send("TurfTime Backend is Running (MySQL)!");
});

// Initialize MySQL database & tables, then start server
initDatabase()
  .then(() => {
    console.log("MySQL Connected & Tables Ready");

    const port = process.env.PORT || 5000;
    app.listen(port, () => {
      console.log(`Server running on port ${port}`);
    });
  })
  .catch((error) => {
    console.error("MySQL Connection Failed:", error.message);
    process.exit(1);
  });
