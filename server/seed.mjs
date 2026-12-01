import crypto from "node:crypto";
import { pool, dbConfig } from "./config/db.mjs";
import { todayIso, calculateBookingPrice } from "../shared/pricing.mjs";

const hash = (value) => crypto.createHash("sha256").update(value).digest("hex");

async function columnExists(table, column) {
  const [rows] = await pool.execute(
    `SELECT COLUMN_NAME FROM INFORMATION_SCHEMA.COLUMNS
     WHERE TABLE_SCHEMA = ? AND TABLE_NAME = ? AND COLUMN_NAME = ?`,
    [dbConfig.database, table, column]
  );
  return rows.length > 0;
}

export async function ensureSchema() {
  // 1. Ensure new tables exist
  await pool.query(`
    CREATE TABLE IF NOT EXISTS sport_types (
      id VARCHAR(50) PRIMARY KEY,
      nama VARCHAR(100) NOT NULL,
      created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
    )
  `);

  // 2. Upgrade users table if needed
  if (!(await columnExists("users", "username"))) {
    await pool.query(`ALTER TABLE users ADD COLUMN username VARCHAR(100) NULL AFTER id`);
    await pool.query(`UPDATE users SET username = COALESCE(NULLIF(SUBSTRING_INDEX(email, '@', 1), ''), LOWER(id)) WHERE username IS NULL`);
    await pool.query(`ALTER TABLE users MODIFY COLUMN username VARCHAR(100) NOT NULL, ADD UNIQUE KEY uq_users_username (username)`);
  }

  // 3. Upgrade courts table if needed
  const courtAlterations = [
    ["open_hour", "ADD COLUMN open_hour TINYINT UNSIGNED NOT NULL DEFAULT 7 AFTER spec"],
    ["close_hour", "ADD COLUMN close_hour TINYINT UNSIGNED NOT NULL DEFAULT 22 AFTER open_hour"],
    ["lamp_start_hour", "ADD COLUMN lamp_start_hour TINYINT UNSIGNED NOT NULL DEFAULT 17 AFTER close_hour"],
    ["status", "ADD COLUMN status ENUM('aktif', 'nonaktif') NOT NULL DEFAULT 'aktif' AFTER lamp_start_hour"],
    ["weekday_day_price", "ADD COLUMN weekday_day_price DECIMAL(12,2) NOT NULL DEFAULT 0 AFTER status"],
    ["weekday_night_price", "ADD COLUMN weekday_night_price DECIMAL(12,2) NOT NULL DEFAULT 0 AFTER weekday_day_price"],
    ["weekend_day_price", "ADD COLUMN weekend_day_price DECIMAL(12,2) NOT NULL DEFAULT 0 AFTER weekday_night_price"],
    ["weekend_night_price", "ADD COLUMN weekend_night_price DECIMAL(12,2) NOT NULL DEFAULT 0 AFTER weekend_day_price"],
  ];
  for (const [col, ddl] of courtAlterations) {
    if (!(await columnExists("courts", col))) {
      await pool.query(`ALTER TABLE courts ${ddl}`);
    }
  }
  await pool.query(`ALTER TABLE courts MODIFY COLUMN img LONGTEXT`);

  if (await columnExists("courts", "reg_price")) {
    await pool.query(`
      UPDATE courts
      SET
        weekday_day_price = IF(weekday_day_price = 0, IF(reg_price < 1000, reg_price * 1000, reg_price), weekday_day_price),
        weekday_night_price = IF(weekday_night_price = 0, IF(peak_price < 1000, peak_price * 1000, peak_price), weekday_night_price),
        weekend_day_price = IF(weekend_day_price = 0, IF(reg_price < 1000, reg_price * 1000, reg_price) + 20000, weekend_day_price),
        weekend_night_price = IF(weekend_night_price = 0, IF(peak_price < 1000, peak_price * 1000, peak_price) + 25000, weekend_night_price)
    `);
  }

  // 4. Upgrade bookings table if needed
  const bookingAlterations = [
    ["start_hour", "ADD COLUMN start_hour TINYINT UNSIGNED NOT NULL DEFAULT 7 AFTER date_booking"],
    ["end_hour", "ADD COLUMN end_hour TINYINT UNSIGNED NOT NULL DEFAULT 8 AFTER start_hour"],
    ["duration_hours", "ADD COLUMN duration_hours TINYINT UNSIGNED NOT NULL DEFAULT 1 AFTER end_hour"],
    ["created_by", "ADD COLUMN created_by VARCHAR(150) AFTER catatan"],
  ];
  for (const [col, ddl] of bookingAlterations) {
    if (!(await columnExists("bookings", col))) {
      await pool.query(`ALTER TABLE bookings ${ddl}`);
    }
  }

  // Normalize old status enum & values ('cod','pending' -> 'menunggu_pembayaran')
  await pool.query(`
    ALTER TABLE bookings
    MODIFY COLUMN status ENUM('cod', 'pending', 'menunggu_pembayaran', 'lunas', 'selesai', 'batal')
    NOT NULL DEFAULT 'menunggu_pembayaran'
  `);
  await pool.query(`
    UPDATE bookings
    SET status = 'menunggu_pembayaran'
    WHERE status IN ('cod', 'pending')
  `);
  await pool.query(`
    ALTER TABLE bookings
    MODIFY COLUMN status ENUM('menunggu_pembayaran', 'lunas', 'selesai', 'batal')
    NOT NULL DEFAULT 'menunggu_pembayaran'
  `);

  // Normalize date_booking to DATE safely
  const [dateCol] = await pool.execute(
    `SELECT DATA_TYPE FROM INFORMATION_SCHEMA.COLUMNS
     WHERE TABLE_SCHEMA = ? AND TABLE_NAME = 'bookings' AND COLUMN_NAME = 'date_booking'`,
    [dbConfig.database]
  );
  if (dateCol[0] && dateCol[0].DATA_TYPE !== "date") {
    const today = todayIso();
    await pool.query(
      `UPDATE bookings SET date_booking = ? WHERE date_booking IS NULL OR date_booking NOT REGEXP '^[0-9]{4}-[0-9]{2}-[0-9]{2}$'`,
      [today]
    );
    await pool.query(`ALTER TABLE bookings MODIFY COLUMN date_booking DATE NOT NULL`);
  }

  // Extract start/end hour from time_booking for legacy rows if needed
  const [legacyBookings] = await pool.query(`SELECT id, time_booking, start_hour, end_hour FROM bookings`);
  for (const b of legacyBookings) {
    const m = String(b.time_booking || "").match(/(\d{1,2}):00\s*-\s*(\d{1,2}):00/);
    if (m) {
      const sh = Number(m[1]);
      const eh = Number(m[2]);
      if (eh > sh) {
        await pool.execute(
          `UPDATE bookings SET start_hour = ?, end_hour = ?, duration_hours = ? WHERE id = ?`,
          [sh, eh, eh - sh, b.id]
        );
      }
    }
  }

  // 5. Upgrade audit_logs table if needed
  if (!(await columnExists("audit_logs", "actor_role"))) {
    await pool.query(`ALTER TABLE audit_logs ADD COLUMN actor_role VARCHAR(30) NULL AFTER actor`);
  }
  if (!(await columnExists("audit_logs", "action_type"))) {
    await pool.query(
      `ALTER TABLE audit_logs ADD COLUMN action_type ENUM('login', 'booking', 'bayar', 'batal', 'ekspor', 'lainnya') NOT NULL DEFAULT 'lainnya' AFTER actor_role`
    );
  }
  await pool.query(`ALTER TABLE audit_logs MODIFY COLUMN actor VARCHAR(150) NOT NULL`);
}

async function seed() {
  await ensureSchema();

  const sportTypes = [
    ["sepak-bola", "Sepak Bola"],
    ["mini-soccer", "Mini Soccer"],
    ["futsal", "Futsal"],
    ["voli", "Voli"],
    ["tennis", "Tennis"],
    ["padel", "Padel"],
    ["badminton", "Badminton"],
  ];
  for (const [id, nama] of sportTypes) {
    await pool.execute(
      `INSERT INTO sport_types (id, nama) VALUES (?, ?) ON DUPLICATE KEY UPDATE nama = VALUES(nama)`,
      [id, nama]
    );
  }

  const users = [
    ["USR-ADMIN-001", "admin", "Administrator", "admin@lapanganku.id", "08110000001", hash("admin123"), "admin"],
    ["USR-PETUGAS-001", "petugas", "Petugas Kasir", "petugas@lapanganku.id", "08110000002", hash("petugas123"), "petugas"],
    ["USR-PENYEWA-001", "penyewa1", "Budi Santoso", "penyewa1@lapanganku.id", "081234567801", hash("penyewa123"), "penyewa"],
    ["USR-PENYEWA-002", "penyewa2", "Siti Rahmawati", "penyewa2@lapanganku.id", "081234567802", hash("penyewa123"), "penyewa"],
  ];
  for (const [id, username, nama, email, wa, passwordHash, role] of users) {
    await pool.execute(
      `INSERT INTO users (id, username, nama, email, wa, password_hash, role, aktif)
       VALUES (?, ?, ?, ?, ?, ?, ?, 1)
       ON DUPLICATE KEY UPDATE
         nama = COALESCE(nama, VALUES(nama)),
         role = VALUES(role)`,
      [id, username, nama, email, wa, passwordHash, role]
    );
  }

  // Ensure SVG placeholder images for seeded courts if no image is set
  const makeCourtImg = (title, bg) =>
    "data:image/svg+xml;utf8," +
    encodeURIComponent(
      `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="420" viewBox="0 0 800 420">` +
        `<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="${bg}"/><stop offset="100%" stop-color="#0f172a"/></linearGradient></defs>` +
        `<rect width="800" height="420" fill="url(#g)"/>` +
        `<rect x="40" y="40" width="720" height="340" rx="18" fill="none" stroke="rgba(255,255,255,0.45)" stroke-width="4"/>` +
        `<line x1="400" y1="40" x2="400" y2="380" stroke="rgba(255,255,255,0.35)" stroke-width="3"/>` +
        `<circle cx="400" cy="210" r="65" fill="none" stroke="rgba(255,255,255,0.35)" stroke-width="3"/>` +
        `<text x="400" y="218" text-anchor="middle" fill="#ffffff" font-family="system-ui,sans-serif" font-size="36" font-weight="700">${title}</text>` +
        `</svg>`
    );

  const courts = [
    {
      id: "CRT-FUTSAL-001",
      name: "Arena Futsal Pro A",
      sport: "futsal",
      spec: "Vinyl Interlock Pro • Indoor • Tribun Penonton",
      openHour: 7,
      closeHour: 22,
      lampStartHour: 17,
      status: "aktif",
      weekdayDayPrice: 110000,
      weekdayNightPrice: 150000,
      weekendDayPrice: 135000,
      weekendNightPrice: 180000,
      img: makeCourtImg("ARENA FUTSAL PRO A", "#059669"),
    },
    {
      id: "CRT-MINI-001",
      name: "Lapangan Mini Soccer Garuda",
      sport: "mini-soccer",
      spec: "Rumput Sintetis FIFA Quality • Outdoor",
      openHour: 7,
      closeHour: 23,
      lampStartHour: 17,
      status: "aktif",
      weekdayDayPrice: 250000,
      weekdayNightPrice: 350000,
      weekendDayPrice: 300000,
      weekendNightPrice: 420000,
      img: makeCourtImg("MINI SOCCER GARUDA", "#0284c7"),
    },
    {
      id: "CRT-BADMINTON-001",
      name: "GOR Badminton Jaya 1",
      sport: "badminton",
      spec: "Karpet Li-Ning BWF • Indoor AC",
      openHour: 7,
      closeHour: 22,
      lampStartHour: 17,
      status: "aktif",
      weekdayDayPrice: 60000,
      weekdayNightPrice: 85000,
      weekendDayPrice: 75000,
      weekendNightPrice: 100000,
      img: makeCourtImg("BADMINTON JAYA 1", "#d97706"),
    },
    {
      id: "CRT-PADEL-001",
      name: "Padel Court Sunset",
      sport: "padel",
      spec: "Panoramic Glass • Mondo Turf",
      openHour: 7,
      closeHour: 22,
      lampStartHour: 17,
      status: "aktif",
      weekdayDayPrice: 180000,
      weekdayNightPrice: 240000,
      weekendDayPrice: 220000,
      weekendNightPrice: 280000,
      img: makeCourtImg("PADEL COURT SUNSET", "#7c3aed"),
    },
  ];

  for (const c of courts) {
    await pool.execute(
      `INSERT IGNORE INTO courts
       (id, name, sport, spec, open_hour, close_hour, lamp_start_hour, status,
        weekday_day_price, weekday_night_price, weekend_day_price, weekend_night_price,
        img, booked_json, maintenance_json)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, '[]', '[]')`,
      [
        c.id,
        c.name,
        c.sport,
        c.spec,
        c.openHour,
        c.closeHour,
        c.lampStartHour,
        c.status,
        c.weekdayDayPrice,
        c.weekdayNightPrice,
        c.weekendDayPrice,
        c.weekendNightPrice,
        c.img,
      ]
    );
  }

  // Seed sample bookings if none exist for the new seeded courts
  const today = todayIso();
  const sampleCalc1 = calculateBookingPrice(courts[0], today, 16, 18);
  const sampleCalc2 = calculateBookingPrice(courts[2], today, 19, 21);

  const sampleBookings = [
    [
      "BKG-SEED-001",
      "USR-PENYEWA-001",
      courts[0].name,
      courts[0].id,
      "Budi Santoso",
      "081234567801",
      "penyewa1@lapanganku.id",
      today,
      16,
      18,
      2,
      "16:00 - 18:00 WIB",
      sampleCalc1.total,
      "menunggu_pembayaran",
      "tunai",
      "Menunggu pembayaran di kasir",
      "Booking awal seed",
      "penyewa1",
    ],
    [
      "BKG-SEED-002",
      "USR-PENYEWA-002",
      courts[2].name,
      courts[2].id,
      "Siti Rahmawati",
      "081234567802",
      "penyewa2@lapanganku.id",
      today,
      19,
      21,
      2,
      "19:00 - 21:00 WIB",
      sampleCalc2.total,
      "lunas",
      "tunai",
      "Lunas di kasir",
      "",
      "petugas",
    ],
  ];

  for (const b of sampleBookings) {
    await pool.execute(
      `INSERT IGNORE INTO bookings
       (id, user_id, court, court_id, nama, wa, email, date_booking, start_hour, end_hour, duration_hours, time_booking, total, status, payment_method, via, catatan, created_by)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      b
    );
  }

  console.log("Skema dan data seed berhasil dijalankan.");
}

if (import.meta.url === `file:///${process.argv[1].replace(/\\/g, "/")}` || process.argv[1]?.endsWith("seed.mjs")) {
  seed()
    .then(() => pool.end())
    .catch((err) => {
      console.error("Gagal menjalankan seed:", err);
      process.exit(1);
    });
}
