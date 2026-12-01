import { pool } from "../config/db.mjs";

export const ReportModel = {
  async getRevenuePerCourt(startDate = null, endDate = null) {
    const hasRange = Boolean(startDate && endDate);
    const dateCond = hasRange ? "AND b.date_booking BETWEEN ? AND ?" : "";
    const dateParams = hasRange ? [startDate, endDate] : [];

    const [perCourtRows] = await pool.execute(
      `SELECT
         c.id AS court_id,
         c.name AS court_name,
         c.sport AS sport,
         COUNT(b.id) AS tx_count,
         COALESCE(SUM(b.duration_hours), 0) AS total_hours,
         COALESCE(SUM(b.total), 0) AS total_revenue
       FROM courts c
       LEFT JOIN bookings b
         ON b.court_id = c.id
         AND b.status IN ('lunas', 'selesai')
         ${dateCond}
       GROUP BY c.id, c.name, c.sport
       ORDER BY total_revenue DESC, c.name ASC`,
      dateParams
    );

    const [cancelRows] = await pool.execute(
      `SELECT COUNT(*) AS cancelled_count, COALESCE(SUM(total), 0) AS cancelled_value
       FROM bookings b
       WHERE b.status = 'batal' ${dateCond}`,
      dateParams
    );

    const perCourt = perCourtRows.map((r) => ({
      courtId: r.court_id,
      courtName: r.court_name,
      sport: r.sport,
      txCount: Number(r.tx_count || 0),
      totalHours: Number(r.total_hours || 0),
      totalRevenue: Number(r.total_revenue || 0),
    }));

    return {
      startDate: hasRange ? startDate : null,
      endDate: hasRange ? endDate : null,
      totalRevenue: perCourt.reduce((sum, r) => sum + r.totalRevenue, 0),
      totalTransactions: perCourt.reduce((sum, r) => sum + r.txCount, 0),
      totalHours: perCourt.reduce((sum, r) => sum + r.totalHours, 0),
      cancelledCount: Number(cancelRows[0]?.cancelled_count || 0),
      cancelledValue: Number(cancelRows[0]?.cancelled_value || 0),
      perCourt,
    };
  },
};
