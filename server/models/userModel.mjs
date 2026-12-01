import { pool } from "../config/db.mjs";

export const UserModel = {
  async findAll(roleFilter = null) {
    const sql = roleFilter
      ? "SELECT * FROM users WHERE role = ? ORDER BY created_at ASC"
      : "SELECT * FROM users ORDER BY created_at ASC";
    const [rows] = roleFilter ? await pool.execute(sql, [roleFilter]) : await pool.query(sql);
    return rows;
  },

  async findById(id) {
    const [rows] = await pool.execute("SELECT * FROM users WHERE id = ? LIMIT 1", [id]);
    return rows[0] || null;
  },

  async findByUsername(username) {
    const [rows] = await pool.execute(
      "SELECT * FROM users WHERE LOWER(username) = LOWER(?) LIMIT 1",
      [username]
    );
    return rows[0] || null;
  },

  async findByEmail(email) {
    const [rows] = await pool.execute(
      "SELECT * FROM users WHERE LOWER(email) = LOWER(?) LIMIT 1",
      [email]
    );
    return rows[0] || null;
  },

  async findActiveByLoginKey(key) {
    const [rows] = await pool.execute(
      `SELECT * FROM users
       WHERE aktif = 1 AND (LOWER(username) = LOWER(?) OR LOWER(email) = LOWER(?) OR wa = ?)
       LIMIT 1`,
      [key, key, key]
    );
    return rows[0] || null;
  },

  async create({ id, username, nama, email, wa, passwordHash, role = "penyewa", aktif = 1 }) {
    await pool.execute(
      `INSERT INTO users (id, username, nama, email, wa, password_hash, role, aktif)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [id, username, nama, email, wa, passwordHash, role, aktif ? 1 : 0]
    );
    return this.findById(id);
  },

  async update(id, { username, nama, email, wa, passwordHash, role, aktif }) {
    await pool.execute(
      `UPDATE users
       SET username = ?, nama = ?, email = ?, wa = ?, password_hash = ?, role = ?, aktif = ?
       WHERE id = ?`,
      [username, nama, email, wa, passwordHash, role, aktif ? 1 : 0, id]
    );
    return this.findById(id);
  },

  async remove(id) {
    await pool.execute("DELETE FROM users WHERE id = ?", [id]);
  },
};
