const { getPool } = require("../config/db");

const formatUser = (row) => {
  if (!row) return null;
  return {
    _id: row.id,
    id: row.id,
    name: row.name,
    phone: row.phone,
    isVerified: Boolean(row.is_verified),
    createdAt: row.created_at,
    updatedAt: row.updated_at
  };
};

const findById = async (id) => {
  const [rows] = await getPool().execute(
    "SELECT id, name, phone, is_verified, created_at, updated_at FROM users WHERE id = ? LIMIT 1",
    [id]
  );
  return formatUser(rows[0]);
};

const findByPhone = async (phone) => {
  const [rows] = await getPool().execute(
    "SELECT id, name, phone, is_verified, created_at, updated_at FROM users WHERE phone = ? LIMIT 1",
    [phone]
  );
  return formatUser(rows[0]);
};

const create = async ({ name, phone, isVerified = true }) => {
  const [result] = await getPool().execute(
    "INSERT INTO users (name, phone, is_verified) VALUES (?, ?, ?)",
    [name, phone, isVerified ? 1 : 0]
  );
  return findById(result.insertId);
};

module.exports = { findById, findByPhone, create };
