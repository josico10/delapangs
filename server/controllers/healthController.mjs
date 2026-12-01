import { pool, dbConfig } from "../config/db.mjs";
import { renderJson } from "../views/jsonView.mjs";

export const HealthController = {
  async check(_req, res) {
    await pool.query("SELECT 1");
    renderJson(res, 200, { ok: true, database: dbConfig.database });
  },
};
