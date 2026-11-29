const { getPool } = require("../config/db");

const formatOtp = (row) => {
  if (!row) return null;
  return {
    id: row.id,
    phone: row.phone,
    otpHash: row.otp_hash,
    expiresAt: row.expires_at,
    createdAt: row.created_at
  };
};

const deleteByPhone = async (phone) => {
  await getPool().execute("DELETE FROM otps WHERE phone = ?", [phone]);
};

const create = async ({ phone, otpHash, expiresAt }) => {
  const [result] = await getPool().execute(
    "INSERT INTO otps (phone, otp_hash, expires_at) VALUES (?, ?, ?)",
    [phone, otpHash, expiresAt]
  );
  return { id: result.insertId, phone, otpHash, expiresAt };
};

const findLatestByPhone = async (phone) => {
  const [rows] = await getPool().execute(
    "SELECT id, phone, otp_hash, expires_at, created_at FROM otps WHERE phone = ? ORDER BY id DESC LIMIT 1",
    [phone]
  );
  return formatOtp(rows[0]);
};

module.exports = { deleteByPhone, create, findLatestByPhone };
