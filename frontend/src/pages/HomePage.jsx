import { useState } from "react";
import "../App.css";
import Footer from "../components/Footer";
import Navbar from "../components/Navbar";
import { getStoredUser } from "../utils/auth";

function HomePage() {
  const [loggedInUser, setLoggedInUser] = useState(() => getStoredUser());

  const handleLogout = () => {
    setLoggedInUser(null);
  };

  return (
    <div className="app">
      <Navbar
        loggedInUser={loggedInUser}
        onLogout={handleLogout}
        isHomePage
      />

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
            <a href="/booking.html" className="primary-button">
              Book Your Slot
            </a>
          ) : (
            <a href="/login.html" className="primary-button">
              Login to Book
            </a>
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

      <Footer />
    </div>
  );
}

export default HomePage;
