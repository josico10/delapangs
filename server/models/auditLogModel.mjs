import { pool } from "../config/db.mjs";

export const AuditLogModel = {
  async create({ actor, actorRole = null, actionType = "lainnya", action }) {
    await pool.execute(
      "INSERT INTO audit_logs (actor, actor_role, action_type, action) VALUES (?, ?, ?, ?)",
      [actor || "Sistem", actorRole, actionType, action]
    );
  },

  async findPaginated({ actionType, q, limit, offset }) {
    const where = [];
    const params = [];
    if (actionType && actionType !== "semua") {
      where.push("action_type = ?");
      params.push(actionType);
    }
    if (q) {
      where.push("(LOWER(actor) LIKE LOWER(?) OR LOWER(action) LIKE LOWER(?))");
      const like = `%${q}%`;
      params.push(like, like);
    }
    const whereSql = where.length ? `WHERE ${where.join(" AND ")}` : "";

    const [countRows] = await pool.execute(`SELECT COUNT(*) AS total FROM audit_logs ${whereSql}`, params);
    const total = Number(countRows[0]?.total || 0);

    const [rows] = await pool.execute(
      `SELECT id, actor, actor_role, action_type, action, created_at
       FROM audit_logs ${whereSql}
       ORDER BY created_at DESC
       LIMIT ${limit} OFFSET ${offset}`,
      params
    );
    return { rows, total };
  },
};
