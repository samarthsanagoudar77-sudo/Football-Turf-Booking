import { useEffect, useState } from "react";
import "../App.css";
import Footer from "../components/Footer";
import Navbar from "../components/Navbar";
import { API_URL, getStoredUser } from "../utils/auth";

function HomePage() {
  const [loggedInUser, setLoggedInUser] = useState(() => getStoredUser());
  const [availability, setAvailability] = useState({ date: "", duration: "1" });
  const [bookings, setBookings] = useState([]);
  const [availabilityLoading, setAvailabilityLoading] = useState(false);
  const [availabilityError, setAvailabilityError] = useState("");
  const [discountInfo, setDiscountInfo] = useState({
    discountLimit: 5,
    discountPercent: 10,
    discountSlotsRemaining: 5,
    discountEligible: true
  });

  const today = new Date();
  const minDate = [
    today.getFullYear(),
    String(today.getMonth() + 1).padStart(2, "0"),
    String(today.getDate()).padStart(2, "0")
  ].join("-");
  const duration = Number(availability.duration);

  const handleLogout = () => setLoggedInUser(null);

  const formatTime = (hour) => {
    const suffix = hour >= 12 ? "PM" : "AM";
    return `${hour % 12 || 12}:00 ${suffix}`;
  };

  const availableStartTimes = Array.from(
    { length: 16 },
    (_, index) => index + 6
  ).filter((hour) => hour + duration <= 22);

  useEffect(() => {
    if (!availability.date) {
      setBookings([]);
      setAvailabilityError("");
      return;
    }

    const controller = new AbortController();
    const fetchAvailability = async () => {
      setAvailabilityLoading(true);
      setAvailabilityError("");
      try {
        const query = new URLSearchParams({
          date: availability.date,
          duration: String(duration)
        });
        // Public GET endpoint: no login or OTP is required to view slots.
        const response = await fetch(
          `${API_URL}/bookings/availability?${query}`,
          { signal: controller.signal }
        );
        const data = await response.json();
        if (!response.ok) {
          throw new Error(data.message || "Could not load available slots.");
        }
        setBookings(data.bookings || []);
        setDiscountInfo({
          discountLimit: data.discountLimit ?? 5,
          discountPercent: data.discountPercent ?? 10,
          discountSlotsRemaining: data.discountSlotsRemaining ?? 5,
          discountEligible: data.discountEligible ?? true
        });
      } catch (error) {
        if (error.name !== "AbortError") {
          setBookings([]);
          setAvailabilityError(
            error.message === "Failed to fetch"
              ? "Cannot reach the backend. Make sure it is running on port 5000."
              : error.message
          );
        }
      } finally {
        if (!controller.signal.aborted) setAvailabilityLoading(false);
      }
    };

    fetchAvailability();
    return () => controller.abort();
  }, [availability.date, duration]);

  const isSlotBooked = (hour) =>
    bookings.some(
      (item) =>
        Number(item.startTime) < hour + duration &&
        Number(item.endTime) > hour
    );

  const isPastSlot = (hour) =>
    availability.date === minDate && hour <= new Date().getHours();

  const handleAvailabilityChange = (event) => {
    const { name, value } = event.target;
    setAvailability((previous) => ({ ...previous, [name]: value }));
  };

  const handleBookSlot = (hour) => {
    if (isSlotBooked(hour) || isPastSlot(hour)) return;
    // Authentication is required only when the visitor chooses to book.
    window.location.href = loggedInUser?.id ? "/booking.html" : "/login.html";
  };

  return (
    <div className="app">
      <Navbar loggedInUser={loggedInUser} onLogout={handleLogout} isHomePage />

      <section className="hero" id="home">
        <div className="hero-content">
          <p className="eyebrow">YOUR GAME. YOUR TURF.</p>
          <h1>PLAY MORE.<br /><span>WORRY LESS.</span></h1>
          <p>
            Book your football turf in just a few simple steps.
            Get your team together and get ready to play.
          </p>
          <a href="#availability" className="primary-button">Check Availability</a>
        </div>
      </section>

      {/* Public availability checker: visible before login */}
      <section className="booking-section section" id="availability">
        <div className="section-heading">
          <p className="eyebrow">PLAN YOUR GAME</p>
          <h2>CHECK AVAILABLE SLOTS</h2>
          <p>
            View available and booked time slots without logging in.
            Login is needed only when you want to book.
          </p>
        </div>

        <div className="booking-layout">
          <div className="booking-info">
            <h3>Booking Information</h3>
            <p>Opening hours</p>
            <h2>6:00 AM – 10:00 PM</h2>
            <div className="price-info">
              <span>Price per hour</span><strong>₹500</strong>
            </div>
            <div className="price-info">
              <span>Payment method</span><strong>Cash at turf</strong>
            </div>
            <div className="price-info">
              <span>First 5 bookings/day</span><strong>10% OFF</strong>
            </div>
            <p className="small-note">
              Check availability freely. Sign in with your mobile number
              when you are ready to confirm a booking.
            </p>
          </div>

          <div className="booking-form">
            <h3>Check Availability</h3>
            <label htmlFor="home-booking-date">Booking Date</label>
            <input
              id="home-booking-date"
              type="date"
              name="date"
              min={minDate}
              value={availability.date}
              onChange={handleAvailabilityChange}
            />

            <label htmlFor="home-booking-duration">Duration</label>
            <select
              id="home-booking-duration"
              name="duration"
              value={availability.duration}
              onChange={handleAvailabilityChange}
            >
              <option value="1">1 Hour</option>
              <option value="2">2 Hours</option>
              <option value="3">3 Hours</option>
            </select>

            <label>Available Slots</label>
            <p className="slot-help">
              Select a date and duration to see which starting times are available.
            </p>

            {!availability.date && (
              <p className="slot-empty">Select a booking date to check availability.</p>
            )}
            {availability.date && availabilityLoading && (
              <p className="slot-empty">Checking available slots...</p>
            )}
            {availabilityError && <p className="slot-error">{availabilityError}</p>}

            {availability.date && !availabilityLoading && !availabilityError && (
              <>
                <p className={`discount-banner ${discountInfo.discountEligible ? "active" : "used"}`}>
                  {discountInfo.discountEligible
                    ? `🎉 ${discountInfo.discountPercent}% early-bird discount active! ${discountInfo.discountSlotsRemaining} of ${discountInfo.discountLimit} discounted bookings left for ${availability.date}.`
                    : `First ${discountInfo.discountLimit} discounted bookings for ${availability.date} are filled. Standard rate (₹500/hr) applies.`}
                </p>
                <div className="slot-legend">
                  <span><i className="legend-dot available-dot" />Available</span>
                  <span><i className="legend-dot booked-dot" />Booked</span>
                  <span><i className="legend-dot past-dot" />Past</span>
                </div>
                <div className="slot-grid">
                  {availableStartTimes.map((hour) => {
                    const booked = isSlotBooked(hour);
                    const past = isPastSlot(hour);
                    return (
                      <button
                        key={hour}
                        type="button"
                        className={`slot-button ${booked ? "booked" : ""} ${past ? "past" : ""}`}
                        disabled={booked || past}
                        onClick={() => handleBookSlot(hour)}
                      >
                        <strong>{formatTime(hour)}</strong>
                        <small>{booked ? "Booked" : past ? "Past" : "Available"}</small>
                      </button>
                    );
                  })}
                </div>
                <p className="slot-help">
                  Select an available slot to {loggedInUser ? "continue to booking" : "login and book"}.
                </p>
              </>
            )}
          </div>
        </div>
      </section>

      <section className="about section" id="about">
        <div className="section-heading">
          <p className="eyebrow">ABOUT US</p>
          <h2>MAKE EVERY GAME COUNT</h2>
        </div>
        <p className="about-text">
          A dedicated football turf where you can enjoy the game with your friends.
          Choose your preferred date and time, verify your mobile number and confirm your booking.
        </p>
      </section>

      <section className="facilities section" id="facilities">
        <div className="section-heading">
          <p className="eyebrow">WHAT WE OFFER</p>
          <h2>OUR FACILITIES</h2>
        </div>
        <div className="facility-grid">
          <div className="facility-card">
            <div className="facility-icon">⚽</div>
            <h3>Football Turf</h3>
            <p>A dedicated space to enjoy your game.</p>
          </div>
          <div className="facility-card">
            <div className="facility-icon">🕒</div>
            <h3>Flexible Slots</h3>
            <p>Choose 1, 2 or 3-hour booking slots.</p>
          </div>
          <div className="facility-card">
            <div className="facility-icon">📱</div>
            <h3>Easy Booking</h3>
            <p>Verify your mobile number before confirmation.</p>
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
}

export default HomePage;
