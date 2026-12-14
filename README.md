# Football Turf Booking (TurfTime)

A web application to book football turf slots online. Built with multi-page React + Vite for the frontend, Node.js/Express with WampServer MySQL for the backend, and automated end-to-end tests using Selenium WebDriver.

## Features

- Dedicated multi-page frontend (`/home.html`, `/login.html`, `/booking.html`)
- View turf highlights and amenities
- Check live slot availability by date and duration (6:00 AM to 10:00 PM)
- Prevents overlapping bookings and past time selections
- Phone number OTP authentication (login & sign up)
- Instant booking confirmation with cash on venue
- Automated Selenium WebDriver E2E test suite (`selenium-tests/`)

## Tech Stack

- **Frontend:** React, Vite (multi-page), CSS
- **Backend:** Node.js, Express.js, MySQL (`mysql2`)
- **Database:** WampServer MySQL (`turf_booking`)
- **Testing:** Selenium WebDriver (`selenium-webdriver` + Microsoft Edge)

## Project Structure

```text
Football-Turf-Booking/
â”œâ”€â”€ backend/
â”‚   â”œâ”€â”€ config/
â”‚   â”‚   â””â”€â”€ db.js          # MySQL pool & automatic schema setup
â”‚   â”œâ”€â”€ controllers/       # Auth and booking logic
â”‚   â”œâ”€â”€ models/            # MySQL queries (User, Booking, Otp)
â”‚   â”œâ”€â”€ routes/            # Express route handlers
â”‚   â”œâ”€â”€ database.sql       # SQL schema reference
â”‚   â”œâ”€â”€ .env.example       # Example environment variables
â”‚   â”œâ”€â”€ package.json
â”‚   â””â”€â”€ server.js          # App entry point
â”œâ”€â”€ frontend/
â”‚   â”œâ”€â”€ public/            # Static assets
â”‚   â”œâ”€â”€ src/
â”‚   â”‚   â”œâ”€â”€ components/    # Shared Navbar & Footer
â”‚   â”‚   â”œâ”€â”€ pages/         # HomePage, LoginPage, BookingPage
â”‚   â”‚   â””â”€â”€ utils/         # Auth session helpers
â”‚   â”œâ”€â”€ home.html
â”‚   â”œâ”€â”€ login.html
â”‚   â”œâ”€â”€ booking.html
â”‚   â”œâ”€â”€ index.html
â”‚   â”œâ”€â”€ package.json
â”‚   â””â”€â”€ vite.config.js
â”œâ”€â”€ selenium-tests/
â”‚   â”œâ”€â”€ booking.test.js    # Automated Selenium E2E test suite
â”‚   â””â”€â”€ package.json
â””â”€â”€ README.md
```

## Getting Started

### Prerequisites
- Node.js installed
- WampServer installed and running (MySQL on port `3306`)

### 1. Backend Setup

```bash
cd backend
npm install
npm run dev
```

Backend will run on `http://localhost:5000` and automatically create `turf_booking` and its tables (`users`, `otps`, `bookings`).

### 2. Frontend Setup

```bash
cd frontend
npm install
npm run dev
```

Frontend will run on `http://localhost:5173/home.html`.

### 3. Run Selenium Automated Tests

With WampServer, backend (`5000`), and frontend (`5173`) running:

```bash
cd selenium-tests
npm install
npm test
```

## API Endpoints

- `POST /api/auth/request-otp` - Send OTP to phone number
- `POST /api/auth/verify-otp` - Verify OTP and complete login / sign up
- `GET /api/bookings/availability` - Query booked slots by date and duration
- `GET /api/bookings` - Fetch all bookings
- `POST /api/bookings` - Create a new turf booking
