import { useEffect, useState } from "react";
import "../App.css";
import Footer from "../components/Footer";
import Navbar from "../components/Navbar";
import { API_URL, getStoredUser, setStoredUser } from "../utils/auth";

function LoginPage() {
  const [authMode, setAuthMode] = useState("login");
  const [authName, setAuthName] = useState("");
  const [authPhone, setAuthPhone] = useState("");
  const [authOtp, setAuthOtp] = useState("");
  const [authOtpSent, setAuthOtpSent] = useState(false);
  const [authMessage, setAuthMessage] = useState("");
  const [authLoading, setAuthLoading] = useState(false);

  useEffect(() => {
    if (getStoredUser()) {
      window.location.replace("/booking.html");
    }
  }, []);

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

      setStoredUser(user);
      window.location.href = "/booking.html";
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

  return (
    <div className="app">
      <Navbar loggedInUser={null} />

      <main className="auth-page">
        <div className="auth-modal">
          <button
            className="close-modal"
            type="button"
            onClick={() => {
              window.location.href = "/home.html";
            }}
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
      </main>

      <Footer />
    </div>
  );
}

export default LoginPage;
