import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { pool, dbConfig } from "./config/db.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const dbJsonPath = path.join(__dirname, "db.json");

function toMysqlTimestamp(iso) {
  const date = iso ? new Date(iso) : new Date();
  if (Number.isNaN(date.getTime())) return new Date();
  return date;
}

async function migrate() {
  const raw = await fs.readFile(dbJsonPath, "utf8");
  const data = JSON.parse(raw);

  for (const u of data.users || []) {
    await pool.execute(
      `INSERT IGNORE INTO users (id, nama, email, wa, password_hash, role, aktif)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [
        u.id,
        u.nama,
        u.email?.trim() ? u.email.trim() : null,
        u.wa || "",
        u.password,
        u.role || "penyewa",
        u.aktif !== false ? 1 : 0,
      ]
    );
  }

  for (const c of data.courts || []) {
    await pool.execute(
      `INSERT IGNORE INTO courts (id, name, sport, spec, reg_price, peak_price, img, booked_json, maintenance_json)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        c.id,
        c.name,
        c.sport || "futsal",
        c.spec || "",
        Number(c.reg ?? c.reg_price ?? 0),
        Number(c.peak ?? c.peak_price ?? 0),
        c.img || null,
        JSON.stringify(Array.isArray(c.booked) ? c.booked : []),
        JSON.stringify(Array.isArray(c.mtnc) ? c.mtnc : []),
      ]
    );
  }

  for (const b of data.bookings || []) {
    await pool.execute(
      `INSERT IGNORE INTO bookings (id, user_id, court, court_id, nama, wa, email, date_booking, time_booking, total, status, payment_method, via, catatan, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        b.id,
        b.userId ?? b.user_id ?? null,
        b.court,
        b.courtId ?? b.court_id ?? null,
        b.nama || "Penyewa",
        b.wa || "",
        b.email || "",
        b.date ?? b.date_booking ?? "",
        b.time ?? b.time_booking ?? "",
        Number(b.total || 0),
        b.st ?? b.status ?? "cod",
        b.paymentMethod ?? b.payment_method ?? "cod",
        b.via || "",
        b.catatan || "",
        toMysqlTimestamp(b.createdAt),
      ]
    );
  }

  console.log(`Migrasi data ke database '${dbConfig.database}' selesai.`);
  await pool.end();
}

migrate().catch((err) => {
  console.error("Gagal migrasi:", err);
  process.exit(1);
});
