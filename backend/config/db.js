const mysql = require("mysql2/promise");

const useSsl = String(process.env.DB_SSL || "").toLowerCase() === "true";

const DB_CONFIG = {
  host: process.env.DB_HOST || "localhost",
  port: Number(process.env.DB_PORT) || 3306,
  user: process.env.DB_USER || "root",
  password: process.env.DB_PASSWORD || "",
  ...(useSsl ? { ssl: { rejectUnauthorized: false } } : {})
};

const DB_NAME = process.env.DB_NAME || "turf_booking";

let pool = null;

const getPool = () => {
  if (!pool) {
    throw new Error("Database pool has not been initialized yet.");
  }
  return pool;
};

const initDatabase = async () => {
  // Try creating the database for local MySQL; skip if a cloud host restricts CREATE DATABASE
  try {
    const connection = await mysql.createConnection(DB_CONFIG);
    try {
      await connection.query(`CREATE DATABASE IF NOT EXISTS \`${DB_NAME}\``);
    } finally {
      await connection.end();
    }
  } catch (err) {
    console.warn(`Skipping CREATE DATABASE (${err.message}); connecting directly to '${DB_NAME}'.`);
  }

  pool = mysql.createPool({
    ...DB_CONFIG,
    database: DB_NAME,
    waitForConnections: true,
    connectionLimit: 10,
    dateStrings: ["DATE"]
  });

  await pool.query(`
    CREATE TABLE IF NOT EXISTS users (
      id INT AUTO_INCREMENT PRIMARY KEY,
      name VARCHAR(255) NOT NULL,
      phone VARCHAR(20) NOT NULL UNIQUE,
      is_verified TINYINT(1) NOT NULL DEFAULT 1,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
    ) ENGINE=InnoDB
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS otps (
      id INT AUTO_INCREMENT PRIMARY KEY,
      phone VARCHAR(20) NOT NULL,
      otp_hash VARCHAR(255) NOT NULL,
      expires_at DATETIME NOT NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      INDEX idx_otps_phone (phone)
    ) ENGINE=InnoDB
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS bookings (
      id INT AUTO_INCREMENT PRIMARY KEY,
      user_id INT NOT NULL,
      booking_date DATE NOT NULL,
      start_time TINYINT NOT NULL,
      duration TINYINT NOT NULL,
      end_time TINYINT NOT NULL,
      payment_method ENUM('Cash') NOT NULL DEFAULT 'Cash',
      payment_status ENUM('Pending', 'Paid') NOT NULL DEFAULT 'Pending',
      booking_status ENUM('Confirmed', 'Cancelled') NOT NULL DEFAULT 'Confirmed',
      base_amount INT NOT NULL DEFAULT 0,
      discount_percent TINYINT NOT NULL DEFAULT 0,
      discount_amount INT NOT NULL DEFAULT 0,
      total_amount INT NOT NULL DEFAULT 0,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      CONSTRAINT fk_bookings_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      INDEX idx_bookings_date_status (booking_date, booking_status)
    ) ENGINE=InnoDB
  `);

  // Safe migration for existing databases created before discount columns were added
  const extraColumns = [
    ["base_amount", "INT NOT NULL DEFAULT 0"],
    ["discount_percent", "TINYINT NOT NULL DEFAULT 0"],
    ["discount_amount", "INT NOT NULL DEFAULT 0"],
    ["total_amount", "INT NOT NULL DEFAULT 0"]
  ];
  for (const [col, def] of extraColumns) {
    const [cols] = await pool.query(`SHOW COLUMNS FROM bookings LIKE '${col}'`);
    if (cols.length === 0) {
      await pool.query(`ALTER TABLE bookings ADD COLUMN ${col} ${def}`);
    }
  }
};

module.exports = { initDatabase, getPool };
