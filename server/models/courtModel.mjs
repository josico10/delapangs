import { pool } from "../config/db.mjs";

export const CourtModel = {
  async findAll(statusFilter = null) {
    const sql = statusFilter
      ? "SELECT * FROM courts WHERE status = ? ORDER BY created_at ASC"
      : "SELECT * FROM courts ORDER BY created_at ASC";
    const [rows] = statusFilter ? await pool.execute(sql, [statusFilter]) : await pool.query(sql);
    return rows;
  },

  async findById(id) {
    const [rows] = await pool.execute("SELECT * FROM courts WHERE id = ? LIMIT 1", [id]);
    return rows[0] || null;
  },

  async create(data) {
    await pool.execute(
      `INSERT INTO courts
       (id, name, sport, spec, open_hour, close_hour, lamp_start_hour, status,
        weekday_day_price, weekday_night_price, weekend_day_price, weekend_night_price,
        img, booked_json, maintenance_json)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        data.id,
        data.name,
        data.sport,
        data.spec,
        data.openHour,
        data.closeHour,
        data.lampStartHour,
        data.status,
        data.weekdayDayPrice,
        data.weekdayNightPrice,
        data.weekendDayPrice,
        data.weekendNightPrice,
        data.img,
        JSON.stringify(data.booked),
        JSON.stringify(data.mtnc),
      ]
    );
    return this.findById(data.id);
  },

  async update(id, data) {
    await pool.execute(
      `UPDATE courts
       SET name = ?, sport = ?, spec = ?, open_hour = ?, close_hour = ?, lamp_start_hour = ?, status = ?,
           weekday_day_price = ?, weekday_night_price = ?, weekend_day_price = ?, weekend_night_price = ?,
           img = ?, booked_json = ?, maintenance_json = ?
       WHERE id = ?`,
      [
        data.name,
        data.sport,
        data.spec,
        data.openHour,
        data.closeHour,
        data.lampStartHour,
        data.status,
        data.weekdayDayPrice,
        data.weekdayNightPrice,
        data.weekendDayPrice,
        data.weekendNightPrice,
        data.img,
        JSON.stringify(data.booked),
        JSON.stringify(data.mtnc),
        id,
      ]
    );
    return this.findById(id);
  },

  async remove(id) {
    await pool.execute("DELETE FROM courts WHERE id = ?", [id]);
  },
};
