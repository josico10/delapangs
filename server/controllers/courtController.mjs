import { CourtModel } from "../models/courtModel.mjs";
import { HttpError, generateId, parseBody } from "../utils/http.mjs";
import { formatCourt, renderJson } from "../views/jsonView.mjs";

export const CourtController = {
  async index(_req, res, url) {
    const statusFilter = url.searchParams.get("status");
    const rows = await CourtModel.findAll(statusFilter);
    renderJson(res, 200, rows.map(formatCourt));
  },

  async store(req, res) {
    const c = await parseBody(req);
    if (!c.name?.trim()) throw new HttpError(400, "Nama lapangan wajib diisi");
    const openHour = Number(c.openHour ?? 7);
    const closeHour = Number(c.closeHour ?? 22);
    if (openHour >= closeHour) {
      throw new HttpError(400, "Jam tutup harus lebih besar dari jam buka");
    }

    const created = await CourtModel.create({
      id: generateId("CRT-"),
      name: c.name.trim(),
      sport: c.sport || "futsal",
      spec: c.spec || "",
      openHour,
      closeHour,
      lampStartHour: Number(c.lampStartHour ?? 17),
      status: c.status === "nonaktif" ? "nonaktif" : "aktif",
      weekdayDayPrice: Number(c.weekdayDayPrice ?? 0),
      weekdayNightPrice: Number(c.weekdayNightPrice ?? 0),
      weekendDayPrice: Number(c.weekendDayPrice ?? 0),
      weekendNightPrice: Number(c.weekendNightPrice ?? 0),
      img: c.img || null,
      booked: Array.isArray(c.booked) ? c.booked : [],
      mtnc: Array.isArray(c.mtnc) ? c.mtnc : [],
    });
    renderJson(res, 201, formatCourt(created));
  },

  async update(req, res, id) {
    const existing = await CourtModel.findById(id);
    if (!existing) throw new HttpError(404, "Lapangan tidak ditemukan");
    const cur = formatCourt(existing);
    const f = await parseBody(req);

    const openHour = Number(f.openHour ?? cur.openHour);
    const closeHour = Number(f.closeHour ?? cur.closeHour);
    if (openHour >= closeHour) {
      throw new HttpError(400, "Jam tutup harus lebih besar dari jam buka");
    }

    const updated = await CourtModel.update(id, {
      name: f.name !== undefined ? f.name.trim() : cur.name,
      sport: f.sport ?? cur.sport,
      spec: f.spec ?? cur.spec,
      openHour,
      closeHour,
      lampStartHour: Number(f.lampStartHour ?? cur.lampStartHour),
      status: f.status ?? cur.status,
      weekdayDayPrice: Number(f.weekdayDayPrice ?? cur.weekdayDayPrice),
      weekdayNightPrice: Number(f.weekdayNightPrice ?? cur.weekdayNightPrice),
      weekendDayPrice: Number(f.weekendDayPrice ?? cur.weekendDayPrice),
      weekendNightPrice: Number(f.weekendNightPrice ?? cur.weekendNightPrice),
      img: f.img !== undefined ? f.img || null : cur.img || null,
      booked: Array.isArray(f.booked) ? f.booked : cur.booked,
      mtnc: Array.isArray(f.mtnc) ? f.mtnc : cur.mtnc,
    });
    renderJson(res, 200, formatCourt(updated));
  },

  async destroy(_req, res, id) {
    await CourtModel.remove(id);
    renderJson(res, 204, null);
  },
};
