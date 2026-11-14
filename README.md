# Football Turf Booking (TurfTime)

A web application to book football turf slots online. Users can check available time slots for any date, verify their mobile number with OTP, and reserve slots with cash payment on arrival.

## Features

- View turf highlights and amenities
- Check live slot availability by date and duration (6:00 AM to 10:00 PM)
- Prevents overlapping bookings and past time selections
- Phone number OTP authentication (login & sign up)
- Instant booking confirmation with cash on venue

## Tech Stack

- **Frontend:** React, Vite, CSS
- **Backend:** Node.js, Express.js
- **Database:** MongoDB Atlas (Mongoose)

## Project Structure

```text
Football-Turf-Booking/
├── backend/
│   ├── controllers/       # Auth and booking logic
│   ├── models/            # Mongoose schemas (User, Booking, Otp)
│   ├── routes/            # Express route handlers
│   ├── .env.example       # Example environment variables
│   ├── package.json
│   └── server.js          # App entry point
├── frontend/
│   ├── public/            # Static assets
│   ├── src/               # React components and styles
│   ├── index.html
│   ├── package.json
│   └── vite.config.js
└── README.md
```

## Getting Started

### 1. Backend Setup

```bash
cd backend
npm install
```

Create a `.env` file in the `backend` folder:

```env
PORT=5000
MONGODB_URI=your_mongodb_connection_string
OTP_SECRET=your_otp_secret_key
```

Start the backend server:

```bash
npm run dev
# or: npm start
```

Backend will be running at `http://localhost:5000`.

### 2. Frontend Setup

```bash
cd frontend
npm install
npm run dev
```

Frontend will be running at `http://localhost:5173`.

## API Endpoints

- `POST /api/auth/request-otp` - Send OTP to phone number
- `POST /api/auth/verify-otp` - Verify OTP and complete login / sign up
- `GET /api/bookings/availability` - Query booked slots by date and duration
- `GET /api/bookings` - Fetch all bookings
- `POST /api/bookings` - Create a new turf booking
