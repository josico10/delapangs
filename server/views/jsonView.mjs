import { formatHour } from "../../shared/pricing.mjs";
import { parseJsonArray } from "../utils/http.mjs";

const CORS_HEADERS = {
  "Content-Type": "application/json",
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "Content-Type, Authorization",
  "Access-Control-Allow-Methods": "GET,POST,PUT,PATCH,DELETE,OPTIONS",
};

export function renderJson(res, status, data) {
  res.writeHead(status, CORS_HEADERS);
  res.end(status === 204 ? undefined : JSON.stringify(data));
}

export function renderError(res, status, message) {
  renderJson(res, status, { error: message });
}

export function renderPaginated(res, { items, total, page, limit }) {
  renderJson(res, 200, {
    items,
    total,
    page,
    limit,
    totalPages: Math.max(1, Math.ceil(total / limit)),
  });
}

export const formatUser = (r) => ({
  id: r.id,
  username: r.username,
  nama: r.nama,
  email: r.email || "",
  wa: r.wa || "",
  role: r.role,
  aktif: Boolean(r.aktif),
});

export const formatCourt = (r) => ({
  id: r.id,
  name: r.name,
  sport: r.sport,
  spec: r.spec || "",
  openHour: Number(r.open_hour ?? 7),
  closeHour: Number(r.close_hour ?? 22),
  lampStartHour: Number(r.lamp_start_hour ?? 17),
  status: r.status || "aktif",
  weekdayDayPrice: Number(r.weekday_day_price ?? 0),
  weekdayNightPrice: Number(r.weekday_night_price ?? 0),
  weekendDayPrice: Number(r.weekend_day_price ?? 0),
  weekendNightPrice: Number(r.weekend_night_price ?? 0),
  img: r.img || "",
  booked: parseJsonArray(r.booked_json),
  mtnc: parseJsonArray(r.maintenance_json),
});

export const formatBooking = (r) => ({
  id: r.id,
  userId: r.user_id || null,
  courtId: r.court_id || null,
  court: r.court,
  nama: r.nama,
  wa: r.wa || "",
  email: r.email || "",
  date: r.date_str || (r.date_booking ? new Date(r.date_booking).toISOString().slice(0, 10) : ""),
  startHour: Number(r.start_hour ?? 7),
  endHour: Number(r.end_hour ?? 8),
  durationHours: Number(r.duration_hours ?? 1),
  time: r.time_booking || `${formatHour(r.start_hour ?? 7)} - ${formatHour(r.end_hour ?? 8)} WIB`,
  total: Number(r.total || 0),
  st: r.status || "menunggu_pembayaran",
  paymentMethod: r.payment_method || "tunai",
  via: r.via || "",
  catatan: r.catatan || "",
  createdBy: r.created_by || "",
  createdAt: r.created_at ? new Date(r.created_at).toISOString() : new Date().toISOString(),
});

export const formatAuditLog = (r) => ({
  id: r.id,
  actor: r.actor,
  actorRole: r.actor_role || "",
  actionType: r.action_type || "lainnya",
  action: r.action,
  createdAt: r.created_at ? new Date(r.created_at).toISOString() : "",
});
