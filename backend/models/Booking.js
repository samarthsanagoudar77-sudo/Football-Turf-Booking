const { getPool } = require("../config/db");

const formatBooking = (row) => {
  if (!row) return null;
  return {
    _id: row.id,
    id: row.id,
    user: row.user_id,
    bookingDate: row.booking_date,
    startTime: row.start_time,
    duration: row.duration,
    endTime: row.end_time,
    paymentMethod: row.payment_method,
    paymentStatus: row.payment_status,
    bookingStatus: row.booking_status,
    baseAmount: row.base_amount,
    discountPercent: row.discount_percent,
    discountAmount: row.discount_amount,
    totalAmount: row.total_amount,
    createdAt: row.created_at,
    updatedAt: row.updated_at
  };
};

const findOverlapping = async ({ bookingDate, startTime, endTime }) => {
  const [rows] = await getPool().execute(
    `SELECT id FROM bookings
     WHERE booking_date = ?
       AND booking_status = 'Confirmed'
       AND start_time < ?
       AND end_time > ?
     LIMIT 1`,
    [bookingDate, endTime, startTime]
  );
  return rows[0] || null;
};

const countConfirmedByDate = async (bookingDate) => {
  const [rows] = await getPool().execute(
    `SELECT COUNT(*) AS count
     FROM bookings
     WHERE booking_date = ? AND booking_status = 'Confirmed'`,
    [bookingDate]
  );
  return Number(rows[0]?.count || 0);
};

const create = async ({
  userId,
  bookingDate,
  startTime,
  duration,
  endTime,
  paymentMethod = "Cash",
  paymentStatus = "Pending",
  bookingStatus = "Confirmed",
  baseAmount = 0,
  discountPercent = 0,
  discountAmount = 0,
  totalAmount = 0
}) => {
  const [result] = await getPool().execute(
    `INSERT INTO bookings
      (user_id, booking_date, start_time, duration, end_time, payment_method, payment_status, booking_status, base_amount, discount_percent, discount_amount, total_amount)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      userId,
      bookingDate,
      startTime,
      duration,
      endTime,
      paymentMethod,
      paymentStatus,
      bookingStatus,
      baseAmount,
      discountPercent,
      discountAmount,
      totalAmount
    ]
  );

  const [rows] = await getPool().execute(
    "SELECT * FROM bookings WHERE id = ? LIMIT 1",
    [result.insertId]
  );
  return formatBooking(rows[0]);
};

const findConfirmedSlotsByDate = async (bookingDate) => {
  const [rows] = await getPool().execute(
    `SELECT start_time AS startTime, end_time AS endTime
     FROM bookings
     WHERE booking_date = ? AND booking_status = 'Confirmed'`,
    [bookingDate]
  );
  return rows;
};

const findAllWithUser = async () => {
  const [rows] = await getPool().execute(
    `SELECT
       b.id,
       b.booking_date,
       b.start_time,
       b.duration,
       b.end_time,
       b.payment_method,
       b.payment_status,
       b.booking_status,
       b.base_amount,
       b.discount_percent,
       b.discount_amount,
       b.total_amount,
       b.created_at,
       b.updated_at,
       u.id AS user_id,
       u.name AS user_name,
       u.phone AS user_phone
     FROM bookings b
     INNER JOIN users u ON b.user_id = u.id
     ORDER BY b.booking_date ASC, b.start_time ASC`
  );

  return rows.map((row) => ({
    _id: row.id,
    id: row.id,
    user: {
      _id: row.user_id,
      id: row.user_id,
      name: row.user_name,
      phone: row.user_phone
    },
    bookingDate: row.booking_date,
    startTime: row.start_time,
    duration: row.duration,
    endTime: row.end_time,
    paymentMethod: row.payment_method,
    paymentStatus: row.payment_status,
    bookingStatus: row.booking_status,
    baseAmount: row.base_amount,
    discountPercent: row.discount_percent,
    discountAmount: row.discount_amount,
    totalAmount: row.total_amount,
    createdAt: row.created_at,
    updatedAt: row.updated_at
  }));
};

module.exports = {
  findOverlapping,
  countConfirmedByDate,
  create,
  findConfirmedSlotsByDate,
  findAllWithUser
};
