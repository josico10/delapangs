import { pool } from "../config/db.mjs";

const BOOKING_SELECT = `
  SELECT *, DATE_FORMAT(date_booking, '%Y-%m-%d') AS date_str
  FROM bookings
`;

export const BookingModel = {
  async findSlots(date, courtId = null) {
    const params = [date];
    let sql = `SELECT id, court_id, start_hour, end_hour, status FROM bookings WHERE date_booking = ? AND status <> 'batal'`;
    if (courtId) {
      sql += " AND court_id = ?";
      params.push(courtId);
    }
    const [rows] = await pool.execute(sql, params);
    return rows.map((r) => ({
      id: r.id,
      courtId: r.court_id,
      startHour: Number(r.start_hour),
      endHour: Number(r.end_hour),
      status: r.status,
    }));
  },

  async findPaginated({ userId, status, q, limit, offset }) {
    const where = [];
    const params = [];
    if (userId) {
      where.push("user_id = ?");
      params.push(userId);
    }
    if (status && status !== "semua") {
      where.push("status = ?");
      params.push(status);
    }
    if (q) {
      where.push("(LOWER(id) LIKE LOWER(?) OR LOWER(nama) LIKE LOWER(?) OR LOWER(court) LIKE LOWER(?))");
      const like = `%${q}%`;
      params.push(like, like, like);
    }
    const whereSql = where.length ? `WHERE ${where.join(" AND ")}` : "";

    const [countRows] = await pool.execute(`SELECT COUNT(*) AS total FROM bookings ${whereSql}`, params);
    const total = Number(countRows[0]?.total || 0);

    const [rows] = await pool.execute(
      `${BOOKING_SELECT} ${whereSql} ORDER BY created_at DESC LIMIT ${limit} OFFSET ${offset}`,
      params
    );
    return { rows, total };
  },

  async findById(id) {
    const [rows] = await pool.execute(`${BOOKING_SELECT} WHERE id = ? LIMIT 1`, [id]);
    return rows[0] || null;
  },

  async hasConflict({ courtId, date, startHour, endHour }) {
    const [rows] = await pool.execute(
      `SELECT id FROM bookings
       WHERE court_id = ? AND date_booking = ? AND status <> 'batal'
         AND start_hour < ? AND end_hour > ?
       LIMIT 1`,
      [courtId, date, endHour, startHour]
    );
    return rows.length > 0;
  },

  async create(data) {
    await pool.execute(
      `INSERT INTO bookings
       (id, user_id, court, court_id, nama, wa, email, date_booking, start_hour, end_hour, duration_hours, time_booking, total, status, payment_method, via, catatan, created_by)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        data.id,
        data.userId,
        data.court,
        data.courtId,
        data.nama,
        data.wa,
        data.email,
        data.date,
        data.startHour,
        data.endHour,
        data.durationHours,
        data.timeBooking,
        data.total,
        data.status,
        data.paymentMethod,
        data.via,
        data.catatan,
        data.createdBy,
      ]
    );
    return this.findById(data.id);
  },

  async updateStatus(id, { status, via, catatan }) {
    await pool.execute(
      "UPDATE bookings SET status = ?, via = ?, catatan = ? WHERE id = ?",
      [status, via, catatan, id]
    );
    return this.findById(id);
  },

  async remove(id) {
    await pool.execute("DELETE FROM bookings WHERE id = ?", [id]);
  },
};
