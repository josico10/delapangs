import { calculateBookingPrice, formatHour, isValidIsoDate } from "../../shared/pricing.mjs";
import { BookingModel } from "../models/bookingModel.mjs";
import { CourtModel } from "../models/courtModel.mjs";
import { AuditLogModel } from "../models/auditLogModel.mjs";
import { HttpError, generateId, parseBody, parsePagination } from "../utils/http.mjs";
import { formatBooking, formatCourt, renderJson, renderPaginated } from "../views/jsonView.mjs";

const VALID_STATUSES = ["menunggu_pembayaran", "lunas", "selesai", "batal"];

export const BookingController = {
  async slots(_req, res, url) {
    const date = url.searchParams.get("date");
    if (!isValidIsoDate(date)) {
      throw new HttpError(400, "Tanggal tidak valid (YYYY-MM-DD)");
    }
    const courtId = url.searchParams.get("courtId");
    const slots = await BookingModel.findSlots(date, courtId);
    renderJson(res, 200, slots);
  },

  async index(_req, res, url) {
    const { limit, page, offset } = parsePagination(url.searchParams, 10);
    const { rows, total } = await BookingModel.findPaginated({
      userId: url.searchParams.get("userId"),
      status: url.searchParams.get("status"),
      q: String(url.searchParams.get("q") || "").trim(),
      limit,
      offset,
    });
    renderPaginated(res, { items: rows.map(formatBooking), total, page, limit });
  },

  async store(req, res) {
    const b = await parseBody(req);
    if (!b.courtId || !isValidIsoDate(b.date)) {
      throw new HttpError(400, "Lapangan dan tanggal (YYYY-MM-DD) wajib dipilih");
    }
    const courtRow = await CourtModel.findById(b.courtId);
    if (!courtRow) throw new HttpError(404, "Lapangan tidak ditemukan");
    const court = formatCourt(courtRow);
    if (court.status !== "aktif") {
      throw new HttpError(400, "Lapangan sedang nonaktif / tidak tersedia");
    }

    const startHour = Number(b.startHour);
    const endHour = Number(b.endHour);
    if (!Number.isInteger(startHour) || !Number.isInteger(endHour) || endHour <= startHour) {
      throw new HttpError(400, "Jam mulai dan jam selesai tidak valid");
    }
    if (startHour < court.openHour || endHour > court.closeHour) {
      throw new HttpError(
        400,
        `Jam booking harus di antara jam operasional ${formatHour(court.openHour)} - ${formatHour(court.closeHour)}`
      );
    }
    for (let h = startHour; h < endHour; h += 1) {
      if (court.mtnc.includes(h)) {
        throw new HttpError(400, `Jam ${formatHour(h)} sedang maintenance`);
      }
    }

    if (await BookingModel.hasConflict({ courtId: court.id, date: b.date, startHour, endHour })) {
      throw new HttpError(409, "Slot jam yang dipilih sudah terisi pada tanggal tersebut");
    }

    const namaPemesan = String(b.nama || "").trim();
    if (!namaPemesan) throw new HttpError(400, "Nama pemesan wajib diisi");

    const calc = calculateBookingPrice(court, b.date, startHour, endHour);
    const bookingId = b.id || generateId("BKG-");
    const initialStatus =
      b.actorRole === "petugas" && b.st === "lunas" ? "lunas" : "menunggu_pembayaran";
    const timeText = `${formatHour(startHour)} - ${formatHour(endHour)} WIB`;

    const created = await BookingModel.create({
      id: bookingId,
      userId: b.userId || null,
      court: court.name,
      courtId: court.id,
      nama: namaPemesan,
      wa: b.wa || "",
      email: b.email || "",
      date: b.date,
      startHour,
      endHour,
      durationHours: calc.duration,
      timeBooking: timeText,
      total: calc.total,
      status: initialStatus,
      paymentMethod: b.paymentMethod || "tunai",
      via: b.via || (initialStatus === "lunas" ? "Tunai di kasir (petugas)" : "Menunggu pembayaran di kasir"),
      catatan: b.catatan || "",
      createdBy: b.actor || namaPemesan,
    });

    await AuditLogModel.create({
      actor: b.actor || namaPemesan,
      actorRole: b.actorRole || "penyewa",
      actionType: "booking",
      action: `Membuat booking ${bookingId} (${court.name}, ${b.date} ${timeText}, Rp ${calc.total.toLocaleString("id-ID")})`,
    });
    if (initialStatus === "lunas") {
      await AuditLogModel.create({
        actor: b.actor || "Petugas",
        actorRole: b.actorRole || "petugas",
        actionType: "bayar",
        action: `Konfirmasi pembayaran lunas untuk booking ${bookingId} sebesar Rp ${calc.total.toLocaleString("id-ID")}`,
      });
    }

    renderJson(res, 201, formatBooking(created));
  },

  async update(req, res, id) {
    const existingRow = await BookingModel.findById(id);
    if (!existingRow) throw new HttpError(404, "Booking tidak ditemukan");
    const cur = formatBooking(existingRow);
    const f = await parseBody(req);

    const nextStatus = f.st ?? f.status ?? cur.st;
    if (!VALID_STATUSES.includes(nextStatus)) {
      throw new HttpError(400, "Status booking tidak valid");
    }

    if (f.actorRole === "penyewa") {
      if (cur.userId && f.actorId && cur.userId !== f.actorId) {
        throw new HttpError(403, "Anda tidak berhak mengubah booking pengguna lain");
      }
      if (nextStatus !== "batal" || cur.st !== "menunggu_pembayaran") {
        throw new HttpError(400, "Booking hanya dapat dibatalkan selama status masih menunggu_pembayaran");
      }
    }

    if (nextStatus === "selesai" && cur.st !== "lunas" && cur.st !== "selesai") {
      throw new HttpError(400, "Hanya booking berstatus lunas yang dapat ditandai selesai");
    }

    const updated = await BookingModel.updateStatus(id, {
      status: nextStatus,
      via: f.via ?? cur.via,
      catatan: f.catatan ?? cur.catatan,
    });

    if (nextStatus !== cur.st) {
      const actor = f.actor || cur.nama;
      if (nextStatus === "lunas") {
        await AuditLogModel.create({
          actor,
          actorRole: f.actorRole || "petugas",
          actionType: "bayar",
          action: `Mengonfirmasi pembayaran booking ${cur.id} (${cur.court}, Rp ${cur.total.toLocaleString("id-ID")})`,
        });
      } else if (nextStatus === "batal") {
        await AuditLogModel.create({
          actor,
          actorRole: f.actorRole || "penyewa",
          actionType: "batal",
          action: `Membatalkan booking ${cur.id} (${cur.court}, ${cur.date} ${cur.time})`,
        });
      } else if (nextStatus === "selesai") {
        await AuditLogModel.create({
          actor,
          actorRole: f.actorRole || "petugas",
          actionType: "lainnya",
          action: `Menandai booking ${cur.id} selesai`,
        });
      }
    }

    renderJson(res, 200, formatBooking(updated));
  },

  async destroy(_req, res, id) {
    await BookingModel.remove(id);
    renderJson(res, 204, null);
  },
};
