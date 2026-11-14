import { useEffect, useState } from "react";
import "./App.css";

const API_URL = "http://localhost:5000/api";

function App() {
  const [showAuth, setShowAuth] = useState(false);
  const [authMode, setAuthMode] = useState("login");
  const [authName, setAuthName] = useState("");
  const [authPhone, setAuthPhone] = useState("");
  const [authOtp, setAuthOtp] = useState("");
  const [authOtpSent, setAuthOtpSent] = useState(false);
  const [authMessage, setAuthMessage] = useState("");
  const [authLoading, setAuthLoading] = useState(false);
  const [loggedInUser, setLoggedInUser] = useState(null);

  const [booking, setBooking] = useState({
    date: "",
    startTime: "",
    duration: "1"
  });

  const [message, setMessage] = useState("");
  const [confirmation, setConfirmation] = useState(null);
  const [loading, setLoading] = useState(false);

  // Available slot checker states
  const [availabilityBookings, setAvailabilityBookings] = useState([]);
  const [availabilityLoading, setAvailabilityLoading] = useState(false);
  const [availabilityError, setAvailabilityError] = useState("");
  const [availabilityRefresh, setAvailabilityRefresh] = useState(0);

  const hourlyPrice = 500;

  const today = new Date();

  const minDate = [
    today.getFullYear(),
    String(today.getMonth() + 1).padStart(2, "0"),
    String(today.getDate()).padStart(2, "0")
  ].join("-");

  const duration = Number(booking.duration);

  const startHour =
    booking.startTime === "" ? null : Number(booking.startTime);

  const endHour =
    startHour === null ? null : startHour + duration;

  const totalAmount = duration * hourlyPrice;

  const formatTime = (hour) => {
    if (hour === null) return "";

    const suffix = hour >= 12 ? "PM" : "AM";

    return `${hour % 12 || 12}:00 ${suffix}`;
  };

  // Generate valid starting times
  const availableStartTimes = Array.from(
    { length: 16 },
    (_, index) => index + 6
  ).filter((hour) => hour + duration <= 22);

  // Fetch existing bookings whenever date or duration changes
  useEffect(() => {
    if (!booking.date) {
      setAvailabilityBookings([]);
      setAvailabilityError("");
      return;
    }

    const fetchAvailability = async () => {
      setAvailabilityLoading(true);
      setAvailabilityError("");

      try {
        const query = new URLSearchParams({
          date: booking.date,
          duration: String(duration)
        });

        const response = await fetch(
          `${API_URL}/bookings/availability?${query}`
        );

        const data = await response.json();

        if (!response.ok) {
          throw new Error(
            data.message || "Could not load available slots."
          );
        }

        setAvailabilityBookings(data.bookings || []);
      } catch (error) {
        setAvailabilityBookings([]);

        setAvailabilityError(
          error.message === "Failed to fetch"
            ? "Cannot reach the backend. Make sure it is running on port 5000."
            : error.message
        );
      } finally {
        setAvailabilityLoading(false);
      }
    };

    fetchAvailability();
  }, [booking.date, duration, availabilityRefresh]);

  // Check whether a slot overlaps an existing booking
  const isSlotBooked = (hour) => {
    return availabilityBookings.some(
      (item) =>
        item.startTime < hour + duration &&
        item.endTime > hour
    );
  };

  // Disable past slots when the selected date is today
  const isPastSlot = (hour) => {
    if (booking.date !== minDate) return false;

    const now = new Date();

    return hour <= now.getHours();
  };

  // Handle date and duration changes
  const handleBookingChange = (event) => {
    const { name, value } = event.target;

    setBooking((previous) => {
      const updated = {
        ...previous,
        [name]: value
      };

      if (name === "duration" || name === "date") {
        updated.startTime = "";
      }

      return updated;
    });

    setMessage("");
  };

  // Request OTP
  const requestOtp = async (phone) => {
    const response = await fetch(
      `${API_URL}/auth/request-otp`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          phone: `+91${phone}`
        })
      }
    );

    const data = await response.json();

    if (!response.ok) {
      throw new Error(
        data.message || "Could not generate OTP."
      );
    }

    return data;
  };

  // Verify OTP
  const verifyOtp = async (phone, enteredOtp, name) => {
    const response = await fetch(
      `${API_URL}/auth/verify-otp`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          phone: `+91${phone}`,
          otp: enteredOtp,
          ...(name ? { name } : {})
        })
      }
    );

    const data = await response.json();

    if (!response.ok) {
      throw new Error(
        data.message || "OTP verification failed."
      );
    }

    if (!data.user?.id) {
      throw new Error(
        "Verification response did not contain a user ID."
      );
    }

    return data.user;
  };

  // Submit booking
  const handleBookingSubmit = async (event) => {
    event.preventDefault();

    if (!loggedInUser?.id) {
      setMessage("Please log in before booking.");
      openAuthModal();
      return;
    }

    if (!booking.date || startHour === null) {
      setMessage(
        "Please select a booking date and an available starting time."
      );
      return;
    }

    if (isSlotBooked(startHour) || isPastSlot(startHour)) {
      setMessage(
        "That starting time is no longer available. Please choose another slot."
      );

      setAvailabilityRefresh((value) => value + 1);
      return;
    }

    setLoading(true);
    setMessage("");
    setConfirmation(null);

    try {
      const response = await fetch(
        `${API_URL}/bookings`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json"
          },
          body: JSON.stringify({
            userId: loggedInUser.id,
            bookingDate: booking.date,
            startTime: startHour,
            duration
          })
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || "Booking could not be confirmed."
        );
      }

      setConfirmation({
        id: data.booking?._id || "Confirmed",
        date: booking.date,
        start: formatTime(startHour),
        end: formatTime(endHour),
        amount: totalAmount
      });

      setBooking({
        date: "",
        startTime: "",
        duration: "1"
      });

      setAvailabilityRefresh((value) => value + 1);

    } catch (error) {
      setMessage(
        error.message === "Failed to fetch"
          ? "Cannot reach the booking API. Make sure the backend is running."
          : error.message
      );
    } finally {
      setLoading(false);
    }
  };

  // Send OTP
  const handleAuthSendOtp = async (event) => {
    event.preventDefault();

    if (!/^[6-9]\d{9}$/.test(authPhone)) {
      setAuthMessage(
        "Enter a valid 10-digit Indian mobile number."
      );
      return;
    }

    if (authMode === "signup" && !authName.trim()) {
      setAuthMessage(
        "Enter your name to create an account."
      );
      return;
    }

    setAuthLoading(true);
    setAuthMessage("");

    try {
      await requestOtp(authPhone);

      setAuthOtpSent(true);

      setAuthMessage(
        "OTP generated. Check the backend terminal for the development OTP. SMS delivery is not connected yet."
      );

    } catch (error) {
      setAuthMessage(
        error.message === "Failed to fetch"
          ? "Cannot reach the backend. Make sure it is running."
          : error.message
      );
    } finally {
      setAuthLoading(false);
    }
  };

  // Verify login/signup OTP
  const handleAuthVerifyOtp = async (event) => {
    event.preventDefault();

    if (!/^\d{6}$/.test(authOtp)) {
      setAuthMessage("Enter the 6-digit OTP.");
      return;
    }

    setAuthLoading(true);
    setAuthMessage("");

    try {
      const user = await verifyOtp(
        authPhone,
        authOtp,
        authMode === "signup" ? authName.trim() : ""
      );

      setLoggedInUser(user);
      setShowAuth(false);
      setAuthOtp("");
      setAuthOtpSent(false);
      setAuthMessage("");

    } catch (error) {
      setAuthMessage(
        error.message === "Failed to fetch"
          ? "Cannot reach the backend. Make sure it is running."
          : error.message
      );
    } finally {
      setAuthLoading(false);
    }
  };

  // Open authentication modal
  const openAuthModal = () => {
    setAuthMode("login");
    setAuthName("");
    setAuthPhone("");
    setAuthOtp("");
    setAuthOtpSent(false);
    setAuthMessage("");
    setShowAuth(true);
  };

  // Close authentication modal
  const closeAuthModal = () => {
    setShowAuth(false);
    setAuthMessage("");
  };

  return (
    <div className="app">

      {/* NAVBAR */}
      <nav className="navbar">
        <a href="#home" className="logo">
          TURF<span>TIME</span>
        </a>

        <div className="nav-links">
          <a href="#home">Home</a>
          <a href="#about">About</a>
          <a href="#facilities">Facilities</a>

          {loggedInUser ? (
            <a href="#booking">Book Turf</a>
          ) : (
            <button
              type="button"
              className="nav-book-button"
              onClick={openAuthModal}
            >
              Book Turf
            </button>
          )}
        </div>

        {loggedInUser ? (
          <div className="nav-user">
            <span>Hi, {loggedInUser.name}</span>

            <button
              className="login-button"
              onClick={() => {
                setLoggedInUser(null);
                setMessage("");
                setConfirmation(null);
                setBooking({
                  date: "",
                  startTime: "",
                  duration: "1"
                });
              }}
            >
              Logout
            </button>
          </div>
        ) : (
          <button
            className="login-button"
            onClick={openAuthModal}
          >
            Login / Sign Up
          </button>
        )}
      </nav>

      {/* HERO */}
      <section className="hero" id="home">
        <div className="hero-content">
          <p className="eyebrow">YOUR GAME. YOUR TURF.</p>

          <h1>
            PLAY MORE.
            <br />
            <span>WORRY LESS.</span>
          </h1>

          <p>
            Book your football turf in just a few simple steps.
            Get your team together and get ready to play.
          </p>

          {loggedInUser ? (
            <a href="#booking" className="primary-button">
              Book Your Slot
            </a>
          ) : (
            <button
              type="button"
              className="primary-button"
              onClick={openAuthModal}
            >
              Login to Book
            </button>
          )}
        </div>
      </section>

      {/* ABOUT */}
      <section className="about section" id="about">
        <div className="section-heading">
          <p className="eyebrow">ABOUT US</p>
          <h2>MAKE EVERY GAME COUNT</h2>
        </div>

        <p className="about-text">
          A dedicated football turf where you can enjoy the game
          with your friends. Choose your preferred date and time,
          verify your mobile number and confirm your booking.
        </p>
      </section>

      {/* FACILITIES */}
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

      {/* BOOKING SECTION */}
      {loggedInUser && (
        <section
          className="booking-section section"
          id="booking"
        >
          <div className="section-heading">
            <p className="eyebrow">RESERVE YOUR GAME</p>
            <h2>BOOK YOUR TURF</h2>
            <p>
              Welcome, {loggedInUser.name}. Choose your slot and confirm your booking.
            </p>
          </div>

          <div className="booking-layout">

            <div className="booking-info">
              <h3>Booking Information</h3>

              <p>Opening hours</p>
              <h2>6:00 AM – 10:00 PM</h2>

              <div className="price-info">
                <span>Price per hour</span>
                <strong>₹{hourlyPrice}</strong>
              </div>

              <div className="price-info">
                <span>Payment method</span>
                <strong>Cash at turf</strong>
              </div>

              <p className="small-note">
                Your mobile number is verified through your login.
                Confirm your slot below.
              </p>
            </div>

            <form
              className="booking-form"
              onSubmit={handleBookingSubmit}
            >
              <h3>Booking Details</h3>

              <p className="booking-user-details">
                Booking for <strong>{loggedInUser.name}</strong>
                {" · "}
                {loggedInUser.phone}
              </p>

              {/* DATE */}
              <label htmlFor="date">Booking Date</label>

              <input
                id="date"
                type="date"
                name="date"
                min={minDate}
                value={booking.date}
                onChange={handleBookingChange}
                required
              />

              {/* DURATION */}
              <label htmlFor="duration">Duration</label>

              <select
                id="duration"
                name="duration"
                value={booking.duration}
                onChange={handleBookingChange}
              >
                <option value="1">1 Hour</option>
                <option value="2">2 Hours</option>
                <option value="3">3 Hours</option>
              </select>

              {/* AVAILABLE SLOTS */}
              <label>Available Slots</label>

              <p className="slot-help">
                Select a date and duration to see which starting times are available.
              </p>

              {!booking.date && (
                <p className="slot-empty">
                  Select a booking date to check availability.
                </p>
              )}

              {booking.date && availabilityLoading && (
                <p className="slot-empty">
                  Checking available slots...
                </p>
              )}

              {availabilityError && (
                <p className="slot-error">
                  {availabilityError}
                </p>
              )}

              {booking.date &&
                !availabilityLoading &&
                !availabilityError && (
                  <>
                    <div className="slot-legend">
                      <span>
                        <i className="legend-dot available-dot" />
                        Available
                      </span>

                      <span>
                        <i className="legend-dot booked-dot" />
                        Booked
                      </span>

                      <span>
                        <i className="legend-dot past-dot" />
                        Past
                      </span>
                    </div>

                    <div className="slot-grid">
                      {availableStartTimes.map((hour) => {
                        const booked = isSlotBooked(hour);
                        const past = isPastSlot(hour);
                        const disabled = booked || past;

                        const selected =
                          booking.startTime === String(hour);

                        return (
                          <button
                            key={hour}
                            type="button"
                            className={`slot-button ${
                              selected ? "selected" : ""
                            } ${
                              booked ? "booked" : ""
                            } ${
                              past ? "past" : ""
                            }`}
                            disabled={disabled}
                            onClick={() => {
                              setBooking((previous) => ({
                                ...previous,
                                startTime: String(hour)
                              }));

                              setMessage("");
                            }}
                            aria-pressed={selected}
                          >
                            <strong>
                              {formatTime(hour)}
                            </strong>

                            <small>
                              {booked
                                ? "Booked"
                                : past
                                ? "Past"
                                : selected
                                ? "Selected"
                                : "Available"}
                            </small>
                          </button>
                        );
                      })}
                    </div>
                  </>
                )}

              <input
                type="hidden"
                name="startTime"
                value={booking.startTime}
              />

              {/* BOOKING SUMMARY */}
              {booking.startTime !== "" && (
                <div className="booking-summary">
                  <h4>Booking Summary</h4>

                  <div>
                    <span>Start time</span>
                    <strong>{formatTime(startHour)}</strong>
                  </div>

                  <div>
                    <span>End time</span>
                    <strong>{formatTime(endHour)}</strong>
                  </div>

                  <div>
                    <span>Duration</span>
                    <strong>{duration} hour(s)</strong>
                  </div>

                  <div>
                    <span>Total amount</span>
                    <strong>₹{totalAmount}</strong>
                  </div>

                  <div>
                    <span>Payment</span>
                    <strong>Cash – Pending</strong>
                  </div>
                </div>
              )}

              {message && (
                <p className="status-message">
                  {message}
                </p>
              )}

              <button
                type="submit"
                className="primary-button submit-button"
                disabled={loading}
              >
                {loading
                  ? "Processing..."
                  : "Confirm Booking"}
              </button>

              {/* CONFIRMATION */}
              {confirmation && (
                <div className="confirmation">
                  <h3>Booking Confirmed!</h3>

                  <p>Booking ID: {confirmation.id}</p>
                  <p>Date: {confirmation.date}</p>

                  <p>
                    Time: {confirmation.start} – {confirmation.end}
                  </p>

                  <p>
                    Total amount: ₹{confirmation.amount}
                  </p>

                  <p>Payment: Cash (Pending)</p>
                </div>
              )}
            </form>
          </div>
        </section>
      )}

      {/* FOOTER */}
      <footer className="footer">
        <a href="#home" className="logo">
          TURF<span>TIME</span>
        </a>

        <p>Book your game. Enjoy every moment.</p>
        <p>© 2026 TurfTime. All rights reserved.</p>
      </footer>

      {/* LOGIN / SIGNUP MODAL */}
      {showAuth && (
        <div
          className="modal-overlay"
          onClick={closeAuthModal}
        >
          <div
            className="auth-modal"
            onClick={(event) => event.stopPropagation()}
          >
            <button
              className="close-modal"
              type="button"
              onClick={closeAuthModal}
              aria-label="Close"
            >
              ×
            </button>

            <div className="auth-heading">
              <p className="eyebrow">WELCOME TO TURFTIME</p>

              <h2>
                {authMode === "login"
                  ? "Welcome Back"
                  : "Create Account"}
              </h2>

              <p>
                {authMode === "login"
                  ? "Login using your mobile number."
                  : "Sign up using your name and mobile number."}
              </p>
            </div>

            <div className="auth-tabs">
              <button
                type="button"
                className={authMode === "login" ? "active" : ""}
                onClick={() => {
                  setAuthMode("login");
                  setAuthName("");
                  setAuthOtp("");
                  setAuthOtpSent(false);
                  setAuthMessage("");
                }}
              >
                Login
              </button>

              <button
                type="button"
                className={authMode === "signup" ? "active" : ""}
                onClick={() => {
                  setAuthMode("signup");
                  setAuthOtp("");
                  setAuthOtpSent(false);
                  setAuthMessage("");
                }}
              >
                Sign Up
              </button>
            </div>

            <form
              onSubmit={
                authOtpSent
                  ? handleAuthVerifyOtp
                  : handleAuthSendOtp
              }
              className="auth-form"
            >
              {authMode === "signup" && (
                <>
                  <label htmlFor="authName">
                    Full Name
                  </label>

                  <input
                    id="authName"
                    type="text"
                    value={authName}
                    onChange={(event) =>
                      setAuthName(event.target.value)
                    }
                    placeholder="Enter your name"
                    required
                  />
                </>
              )}

              <label htmlFor="authPhone">
                Mobile Number
              </label>

              <input
                id="authPhone"
                type="tel"
                value={authPhone}
                onChange={(event) => {
                  setAuthPhone(
                    event.target.value
                      .replace(/\D/g, "")
                      .slice(0, 10)
                  );

                  setAuthOtpSent(false);
                  setAuthOtp("");
                  setAuthMessage("");
                }}
                placeholder="10-digit mobile number"
                pattern="[6-9][0-9]{9}"
                maxLength="10"
                required
              />

              {authOtpSent && (
                <>
                  <label htmlFor="authOtp">
                    Enter OTP
                  </label>

                  <input
                    id="authOtp"
                    type="text"
                    value={authOtp}
                    onChange={(event) =>
                      setAuthOtp(
                        event.target.value
                          .replace(/\D/g, "")
                          .slice(0, 6)
                      )
                    }
                    placeholder="Enter 6-digit OTP"
                    maxLength="6"
                    inputMode="numeric"
                    required
                  />
                </>
              )}

              {authMessage && (
                <p className="status-message">
                  {authMessage}
                </p>
              )}

              <button
                type="submit"
                className="primary-button submit-button"
                disabled={authLoading}
              >
                {authLoading
                  ? "Please wait..."
                  : authOtpSent
                  ? "Verify OTP"
                  : "Generate OTP"}
              </button>

              {authOtpSent && (
                <button
                  type="button"
                  className="secondary-button"
                  onClick={handleAuthSendOtp}
                  disabled={authLoading}
                >
                  Resend OTP
                </button>
              )}
            </form>

            <p className="auth-switch">
              {authMode === "login"
                ? "Don't have an account?"
                : "Already have an account?"}
              {" "}

              <button
                type="button"
                onClick={() => {
                  setAuthMode(
                    authMode === "login" ? "signup" : "login"
                  );

                  setAuthName("");
                  setAuthOtp("");
                  setAuthOtpSent(false);
                  setAuthMessage("");
                }}
              >
                {authMode === "login"
                  ? "Sign Up"
                  : "Login"}
              </button>
            </p>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;