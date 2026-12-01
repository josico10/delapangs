import { isValidIsoDate } from "../../shared/pricing.mjs";
import { ReportModel } from "../models/reportModel.mjs";
import { AuditLogModel } from "../models/auditLogModel.mjs";
import { parseBody, parsePagination } from "../utils/http.mjs";
import { formatAuditLog, renderJson, renderPaginated } from "../views/jsonView.mjs";

export const ReportController = {
  async revenue(_req, res, url) {
    const startDate = url.searchParams.get("startDate");
    const endDate = url.searchParams.get("endDate");
    const hasRange = isValidIsoDate(startDate) && isValidIsoDate(endDate);
    const report = await ReportModel.getRevenuePerCourt(
      hasRange ? startDate : null,
      hasRange ? endDate : null
    );
    renderJson(res, 200, report);
  },

  async logExport(req, res) {
    const f = await parseBody(req);
    await AuditLogModel.create({
      actor: f.actor || "Administrator",
      actorRole: f.actorRole || "admin",
      actionType: "ekspor",
      action: f.action || "Ekspor laporan pendapatan",
    });
    renderJson(res, 201, { ok: true });
  },

  async auditIndex(_req, res, url) {
    const { limit, page, offset } = parsePagination(url.searchParams, 15);
    const { rows, total } = await AuditLogModel.findPaginated({
      actionType: url.searchParams.get("actionType"),
      q: String(url.searchParams.get("q") || "").trim(),
      limit,
      offset,
    });
    renderPaginated(res, { items: rows.map(formatAuditLog), total, page, limit });
  },
};
