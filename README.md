# Football Turf Booking (TurfTime)

A web application to book football turf slots online. Built with React for the frontend and Node.js/Express with WampServer MySQL for the backend.

## Features

- View turf highlights and amenities
- Check live slot availability by date and duration (6:00 AM to 10:00 PM)
- Prevents overlapping bookings and past time selections
- Phone number OTP authentication (login & sign up)
- Instant booking confirmation with cash on venue

## Tech Stack

- **Frontend:** React, Vite, CSS
- **Backend:** Node.js, Express.js, MySQL (`mysql2`)
- **Database:** WampServer MySQL (`turf_booking`)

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
â”‚   â”œâ”€â”€ src/               # React components and styles
â”‚   â”œâ”€â”€ index.html
â”‚   â”œâ”€â”€ package.json
â”‚   â””â”€â”€ vite.config.js
â””â”€â”€ README.md
```

## Getting Started

### Prerequisites
- Node.js installed
- WampServer installed and running (MySQL on port `3306`)

### 1. Backend Setup

Make sure **WampServer** is running (green icon in the system tray). The backend automatically creates the `turf_booking` database and tables (`users`, `otps`, `bookings`) on startup. You can also import `backend/database.sql` manually in phpMyAdmin if preferred.

```bash
cd backend
npm install
```

Check `backend/.env`:

```env
PORT=5000
DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=
DB_NAME=turf_booking
OTP_SECRET=your_otp_secret_key
```

Start the backend server:

```bash
npm run dev
# or: npm start
```

Backend will run on `http://localhost:5000`.

### 2. Frontend Setup

```bash
cd frontend
npm install
npm run dev
```

Frontend will run on `http://localhost:5173`.

## API Endpoints

- `POST /api/auth/request-otp` - Send OTP to phone number
- `POST /api/auth/verify-otp` - Verify OTP and complete login / sign up
- `GET /api/bookings/availability` - Query booked slots by date and duration
- `GET /api/bookings` - Fetch all bookings
- `POST /api/bookings` - Create a new turf booking
