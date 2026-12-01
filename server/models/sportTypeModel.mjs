import { pool } from "../config/db.mjs";

export const SportTypeModel = {
  async findAll() {
    const [rows] = await pool.query("SELECT id, nama FROM sport_types ORDER BY nama ASC");
    return rows;
  },

  async findById(id) {
    const [rows] = await pool.execute("SELECT id, nama FROM sport_types WHERE id = ? LIMIT 1", [id]);
    return rows[0] || null;
  },

  async isUsedByCourt(id) {
    const [rows] = await pool.execute("SELECT id FROM courts WHERE sport = ? LIMIT 1", [id]);
    return rows.length > 0;
  },

  async create({ id, nama }) {
    await pool.execute("INSERT INTO sport_types (id, nama) VALUES (?, ?)", [id, nama]);
    return { id, nama };
  },

  async update(id, nama) {
    const [res] = await pool.execute("UPDATE sport_types SET nama = ? WHERE id = ?", [nama, id]);
    return res.affectedRows > 0 ? { id, nama } : null;
  },

  async remove(id) {
    await pool.execute("DELETE FROM sport_types WHERE id = ?", [id]);
  },
};
