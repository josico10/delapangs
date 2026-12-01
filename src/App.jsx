import { useState, useEffect, useCallback } from "react";
import "./index.css";
import Petugas from "./Petugas.jsx";
import Admin from "./Admin.jsx";
import BuktiBooking, { STATUS_INFO } from "./BuktiBooking.jsx";
import { auth, bookingsApi, courtsApi, sportTypesApi } from "./api.js";
import {
  calculateBookingPrice,
  formatDateId,
  formatHour,
  isWeekendDate,
  todayIso,
} from "../shared/pricing.mjs";

const rp = (n) => "Rp " + Number(n || 0).toLocaleString("id-ID");
const SESSION_KEY = "lapanganku-session";

function readSession() {
  try {
    return JSON.parse(localStorage.getItem(SESSION_KEY) || "null");
  } catch {
    return null;
  }
}

function saveSession(session) {
  if (!session) localStorage.removeItem(SESSION_KEY);
  else localStorage.setItem(SESSION_KEY, JSON.stringify(session));
}

function buildNextDays(count = 7) {
  const base = new Date();
  return Array.from({ length: count }, (_, i) => {
    const d = new Date(base);
    d.setDate(base.getDate() + i);
    const iso = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
    return {
      iso,
      dayName: d.toLocaleDateString("id-ID", { weekday: "short" }),
      dayNum: d.getDate(),
      monthName: d.toLocaleDateString("id-ID", { month: "short" }),
    };
  });
}

function Login({ onLogin }) {
  const [tab, setTab] = useState("login");
  const [f, setF] = useState({ username: "", nama: "", wa: "", email: "", pw: "" });
  const [show, setShow] = useState(false);
  const [loading, setLoading] = useState(false);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const reg = tab === "reg";

  const ok = reg
    ? f.username.trim().length >= 3 && f.nama.trim().length >= 3 && f.pw.length >= 6
    : f.username.trim().length >= 3 && f.pw.length >= 6;

  const submit = async () => {
    setLoading(true);
    try {
      if (reg) {
        await auth.register({
          username: f.username.trim(),
          nama: f.nama.trim(),
          wa: f.wa.trim(),
          email: f.email.trim(),
          password: f.pw,
        });
      }
      const user = await auth.login({ username: f.username.trim(), password: f.pw });
      onLogin(user);
    } catch (error) {
      alert(error.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="lg">
      <section className="lg-hero">
        <div className="lg-logo">⚽</div>
        <div>
          <div className="lg-brand">DE<b>LAPANGS</b></div>
          <p style={{ fontSize: 20, opacity: 0.95, marginTop: 10 }}>
            Sewa lapangan olahraga dengan jadwal real-time, tarif weekday/weekend &amp; siang/malam otomatis.
          </p>
        </div>
        <div style={{ display: "grid", gap: 10, maxWidth: 440 }}>
          {[
            ["📅", "Lihat jadwal kosong per tanggal & gambar lapangan"],
            ["💡", "Tarif otomatis: Weekday/Weekend & Siang/Malam (lampu)"],
            ["🎫", "Bukti booking siap cetak & status real-time"],
          ].map(([icon, text]) => (
            <div className="lg-pt" key={text}>
              <span style={{ fontSize: 22 }}>{icon}</span>
              <span>{text}</span>
            </div>
          ))}
        </div>
      </section>
      <section className="lg-form">
        <div className="card login lg-card">
          <h1 style={{ fontSize: 30 }}>{reg ? "Daftar Akun Penyewa" : "Masuk DELAPANGS 👋"}</h1>
          <p style={{ color: "#64748b", margin: "6px 0 16px" }}>
            {reg
              ? "Buat username & kata sandi untuk mulai memesan lapangan."
              : "Masuk dengan username dan kata sandi Anda."}
          </p>
          <div className="seg">
            <button className={!reg ? "on" : ""} onClick={() => setTab("login")}>Masuk</button>
            <button className={reg ? "on" : ""} onClick={() => setTab("reg")}>Daftar</button>
          </div>

          <label className="lbl">Username *</label>
          <input
            value={f.username}
            onChange={set("username")}
            placeholder="Contoh: penyewa1 / admin / petugas"
            onKeyDown={(e) => e.key === "Enter" && ok && submit()}
          />

          {reg && (
            <>
              <label className="lbl">Nama Lengkap *</label>
              <input value={f.nama} onChange={set("nama")} placeholder="Nama lengkap Anda" />
              <div className="two">
                <div>
                  <label className="lbl">No. WhatsApp</label>
                  <input value={f.wa} onChange={set("wa")} placeholder="081234567890" />
                </div>
                <div>
                  <label className="lbl">Email (opsional)</label>
                  <input value={f.email} onChange={set("email")} placeholder="nama@email.com" />
                </div>
              </div>
            </>
          )}

          <label className="lbl">Kata sandi (min. 6 karakter) *</label>
          <div style={{ display: "flex", gap: 6 }}>
            <input
              type={show ? "text" : "password"}
              value={f.pw}
              onChange={set("pw")}
              placeholder="Masukkan kata sandi"
              onKeyDown={(e) => e.key === "Enter" && ok && submit()}
            />
            <button className="tab" style={{ flex: "0 0 70px" }} type="button" onClick={() => setShow(!show)}>
              {show ? "Tutup" : "Lihat"}
            </button>
          </div>

          <button className="btn" style={{ marginTop: 18 }} disabled={!ok || loading} onClick={submit}>
            {loading ? "Memproses..." : reg ? "Daftar & Masuk" : "Masuk"}
          </button>

          {!reg && (
            <div className="panel mono" style={{ marginTop: 16, fontSize: 12, background: "var(--soft)", boxShadow: "none" }}>
              <b>Akun Seed Uji Coba:</b>
              <div>• Penyewa: <b>penyewa1</b> / <b>penyewa123</b></div>
              <div>• Petugas: <b>petugas</b> / <b>petugas123</b></div>
              <div>• Admin: <b>admin</b> / <b>admin123</b></div>
            </div>
          )}

          <p style={{ textAlign: "center", marginTop: 14, color: "#64748b" }}>
            {reg ? (
              <>Sudah punya akun? <u style={{ cursor: "pointer", color: "var(--pri)" }} onClick={() => setTab("login")}><b>Masuk</b></u></>
            ) : (
              <>Belum punya akun? <u style={{ cursor: "pointer", color: "var(--pri)" }} onClick={() => setTab("reg")}><b>Daftar di sini</b></u></>
            )}
          </p>
        </div>
      </section>
    </div>
  );
}

function Jadwal({ user, courts, sportTypes, onBooked }) {
  const [date, setDate] = useState(todayIso);
  const [sport, setSport] = useState("semua");
  const [slots, setSlots] = useState([]);
  const [selectedCourtId, setSelectedCourtId] = useState("");
  const [startHour, setStartHour] = useState(7);
  const [endHour, setEndHour] = useState(8);
  const [form, setForm] = useState({
    nama: user.nama || "",
    wa: user.wa || "",
    email: user.email || "",
    catatan: "",
  });
  const [submitting, setSubmitting] = useState(false);

  const days = buildNextDays(7);
  const activeCourts = courts.filter((c) => c.status === "aktif");
  const filteredCourts = activeCourts.filter((c) => sport === "semua" || c.sport === sport);
  const typeMap = Object.fromEntries(sportTypes.map((t) => [t.id, t.nama]));

  const loadSlots = useCallback(async () => {
    try {
      const data = await bookingsApi.slots({ date });
      setSlots(data);
    } catch (error) {
      alert(error.message);
    }
  }, [date]);

  useEffect(() => {
    loadSlots();
  }, [loadSlots]);

  useEffect(() => {
    if (!selectedCourtId && filteredCourts.length) {
      const first = filteredCourts[0];
      setSelectedCourtId(first.id);
      setStartHour(first.openHour);
      setEndHour(Math.min(first.closeHour, first.openHour + 1));
    }
  }, [filteredCourts, selectedCourtId]);

  const selectedCourt = activeCourts.find((c) => c.id === selectedCourtId) || null;

  const isHourBusy = (court, h) => {
    if (court.mtnc?.includes(h)) return "mtnc";
    const bookedOnDate = slots.some(
      (s) => s.courtId === court.id && h >= s.startHour && h < s.endHour
    );
    return bookedOnDate ? "busy" : "free";
  };

  const selectCourtAndHour = (court, h) => {
    setSelectedCourtId(court.id);
    if (selectedCourtId === court.id && h >= startHour && h < court.closeHour) {
      // Allow extending range if clicking a later hour on same court
      let rangeOk = true;
      for (let x = startHour; x <= h; x += 1) {
        if (isHourBusy(court, x) !== "free") rangeOk = false;
      }
      if (rangeOk && h >= startHour) {
        setEndHour(h + 1);
        return;
      }
    }
    setStartHour(h);
    setEndHour(Math.min(court.closeHour, h + 1));
  };

  const hasConflict = (() => {
    if (!selectedCourt || endHour <= startHour) return true;
    for (let h = startHour; h < endHour; h += 1) {
      if (isHourBusy(selectedCourt, h) !== "free") return true;
    }
    return false;
  })();

  const calc = calculateBookingPrice(selectedCourt, date, startHour, endHour);

  const handleBook = async () => {
    if (!selectedCourt || hasConflict) return alert("Pilih rentang jam yang masih kosong.");
    if (form.nama.trim().length < 2) return alert("Nama pemesan wajib diisi.");
    setSubmitting(true);
    try {
      const created = await bookingsApi.create({
        userId: user.id,
        courtId: selectedCourt.id,
        nama: form.nama.trim(),
        wa: form.wa.trim(),
        email: form.email.trim(),
        date,
        startHour,
        endHour,
        catatan: form.catatan.trim(),
        actor: `${user.nama} (@${user.username})`,
        actorRole: "penyewa",
      });
      await loadSlots();
      onBooked(created);
    } catch (error) {
      alert(error.message);
    } finally {
      setSubmitting(false);
    }
  };

  const startOptions = selectedCourt
    ? Array.from(
        { length: Math.max(0, selectedCourt.closeHour - selectedCourt.openHour) },
        (_, i) => selectedCourt.openHour + i
      )
    : [];

  const endOptions = selectedCourt
    ? Array.from(
        { length: Math.max(0, selectedCourt.closeHour - startHour) },
        (_, i) => startHour + i + 1
      )
    : [];

  return (
    <div className="wrap">
      <div className="bar" style={{ marginBottom: 14 }}>
        <div style={{ display: "flex", gap: 6, flexWrap: "wrap", alignItems: "center" }}>
          <b>Jenis Lapangan:</b>
          <button
            className={"tab" + (sport === "semua" ? " on" : "")}
            style={{ flex: "none", padding: "8px 14px" }}
            onClick={() => setSport("semua")}
          >
            Semua ({activeCourts.length})
          </button>
          {sportTypes.map((t) => (
            <button
              key={t.id}
              className={"tab" + (sport === t.id ? " on" : "")}
              style={{ flex: "none", padding: "8px 14px" }}
              onClick={() => setSport(t.id)}
            >
              {t.nama} ({activeCourts.filter((c) => c.sport === t.id).length})
            </button>
          ))}
        </div>
        <span className="tag">
          {isWeekendDate(date) ? "WEEKEND (SABTU-MINGGU)" : "WEEKDAY (SENIN-JUMAT)"}
        </span>
      </div>

      <div className="card" style={{ padding: 16, marginBottom: 18 }}>
        <div className="row" style={{ flexWrap: "wrap", alignItems: "center", gap: 12, marginBottom: 10 }}>
          <div>
            <b>Pilih Tanggal Main</b>
            <div style={{ color: "#64748b", fontSize: 12 }}>{formatDateId(date)}</div>
          </div>
          <input
            type="date"
            value={date}
            min={todayIso()}
            onChange={(e) => e.target.value && setDate(e.target.value)}
            style={{ width: "auto", minWidth: 180 }}
          />
        </div>
        <div className="days">
          {days.map((d) => (
            <div
              key={d.iso}
              className={"day" + (d.iso === date ? " on" : "")}
              onClick={() => setDate(d.iso)}
            >
              <small>{d.dayName.toUpperCase()}</small>
              <b style={{ display: "block", fontSize: 20 }}>{d.dayNum}</b>
              <small>{d.monthName}</small>
            </div>
          ))}
        </div>
      </div>

      <div className="grid">
        <div>
          {!filteredCourts.length && (
            <div className="card">Belum ada lapangan aktif untuk jenis olahraga ini.</div>
          )}

          {filteredCourts.map((c) => {
            const hours = Array.from(
              { length: Math.max(0, c.closeHour - c.openHour) },
              (_, i) => c.openHour + i
            );
            const isSelected = selectedCourtId === c.id;
            return (
              <div
                key={c.id}
                className="card"
                style={{
                  border: isSelected ? "2px solid var(--pri)" : undefined,
                  padding: 18,
                }}
              >
                <div style={{ display: "grid", gridTemplateColumns: "220px 1fr", gap: 16, marginBottom: 14 }}>
                  <div
                    style={{
                      height: 140,
                      borderRadius: 10,
                      overflow: "hidden",
                      background: "var(--soft)",
                      border: "1px solid var(--line)",
                      display: "grid",
                      placeItems: "center",
                    }}
                  >
                    {c.img ? (
                      <img
                        src={c.img}
                        alt={c.name}
                        style={{ width: "100%", height: "100%", objectFit: "cover" }}
                      />
                    ) : (
                      <span className="mono" style={{ color: "#64748b", fontSize: 12 }}>
                        Belum ada gambar
                      </span>
                    )}
                  </div>

                  <div>
                    <div className="row" style={{ alignItems: "center" }}>
                      <h2 style={{ fontSize: 20 }}>{c.name}</h2>
                      <span className="bx">{typeMap[c.sport] || c.sport}</span>
                    </div>
                    <p style={{ color: "#64748b", margin: "4px 0 8px", fontSize: 13 }}>{c.spec || "-"}</p>
                    <div className="mono" style={{ fontSize: 12, marginBottom: 8 }}>
                      Jam operasional: <b>{formatHour(c.openHour)} - {formatHour(c.closeHour)}</b> · Lampu mulai:{" "}
                      <b>{formatHour(c.lampStartHour)}</b>
                    </div>
                    <div
                      style={{
                        display: "grid",
                        gridTemplateColumns: "1fr 1fr",
                        gap: 6,
                        fontSize: 12,
                        background: "var(--soft)",
                        padding: 10,
                        borderRadius: 8,
                      }}
                    >
                      <div>Weekday Siang: <b>{rp(c.weekdayDayPrice)}/jam</b></div>
                      <div>Weekday Malam: <b>{rp(c.weekdayNightPrice)}/jam</b></div>
                      <div>Weekend Siang: <b>{rp(c.weekendDayPrice)}/jam</b></div>
                      <div>Weekend Malam: <b>{rp(c.weekendNightPrice)}/jam</b></div>
                    </div>
                  </div>
                </div>

                <div className="slots" style={{ gridTemplateColumns: "repeat(auto-fill,minmax(88px,1fr))", marginBottom: 0 }}>
                  {hours.map((h) => {
                    const state = isHourBusy(c, h);
                    const picked = isSelected && h >= startHour && h < endHour;
                    const night = h >= c.lampStartHour;
                    return (
                      <div
                        key={h}
                        className={"slot " + (state === "busy" ? "b" : state === "mtnc" ? "m" : picked ? "s" : "")}
                        onClick={() => {
                          if (state === "free") selectCourtAndHour(c, h);
                        }}
                        title={night ? "Jam malam (memakai lampu)" : "Jam siang (tanpa lampu)"}
                      >
                        <div>{formatHour(h)} {night ? "🌙" : "☀"}</div>
                        <small>
                          {state === "busy" ? "TERISI" : state === "mtnc" ? "MTNC" : picked ? "DIPILIH" : "KOSONG"}
                        </small>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>

        <aside className="card" style={{ alignSelf: "start", position: "sticky", top: 76 }}>
          <h2 style={{ marginBottom: 10 }}>Buat Booking</h2>
          {!selectedCourt ? (
            <p style={{ color: "#64748b" }}>Pilih lapangan dan slot jam di sebelah kiri.</p>
          ) : (
            <>
              {selectedCourt.img && (
                <img
                  src={selectedCourt.img}
                  alt={selectedCourt.name}
                  style={{ width: "100%", height: 120, objectFit: "cover", borderRadius: 10, marginBottom: 10 }}
                />
              )}
              <div className="row"><span>Lapangan</span><b>{selectedCourt.name}</b></div>
              <div className="row"><span>Tanggal</span><b>{formatDateId(date)}</b></div>
              <div className="row">
                <span>Kategori Hari</span>
                <b>{calc.isWeekend ? "Weekend" : "Weekday"}</b>
              </div>

              <div className="two" style={{ marginTop: 8 }}>
                <div>
                  <span className="lbl" style={{ marginTop: 0 }}>Jam Mulai</span>
                  <select
                    value={startHour}
                    onChange={(e) => {
                      const nextStart = Number(e.target.value);
                      setStartHour(nextStart);
                      if (endHour <= nextStart) setEndHour(Math.min(selectedCourt.closeHour, nextStart + 1));
                    }}
                    style={{ width: "100%", padding: 9 }}
                  >
                    {startOptions.map((h) => (
                      <option key={h} value={h}>{formatHour(h)}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <span className="lbl" style={{ marginTop: 0 }}>Jam Selesai</span>
                  <select
                    value={endHour}
                    onChange={(e) => setEndHour(Number(e.target.value))}
                    style={{ width: "100%", padding: 9 }}
                  >
                    {endOptions.map((h) => (
                      <option key={h} value={h}>{formatHour(h)}</option>
                    ))}
                  </select>
                </div>
              </div>

              {hasConflict && (
                <p style={{ color: "#e11d48", fontSize: 12, marginTop: 8 }}>
                  Sebagian jam pada rentang ini sudah terisi atau maintenance. Pilih jam lain.
                </p>
              )}

              <div style={{ background: "var(--soft)", padding: 10, borderRadius: 8, marginTop: 12 }}>
                <div className="row"><span>Durasi</span><b>{calc.duration} jam</b></div>
                {calc.dayHours > 0 && (
                  <div className="row">
                    <span>Siang tanpa lampu ({calc.dayHours} jam)</span>
                    <b>{rp(calc.daySubtotal)}</b>
                  </div>
                )}
                {calc.nightHours > 0 && (
                  <div className="row">
                    <span>Malam pakai lampu ({calc.nightHours} jam)</span>
                    <b>{rp(calc.nightSubtotal)}</b>
                  </div>
                )}
                <div className="row total" style={{ fontSize: 22 }}>
                  <span>TOTAL</span>
                  <span>{rp(calc.total)}</span>
                </div>
              </div>

              <span className="lbl">Nama Pemesan *</span>
              <input value={form.nama} onChange={(e) => setForm({ ...form, nama: e.target.value })} />
              <span className="lbl">No. WhatsApp</span>
              <input value={form.wa} onChange={(e) => setForm({ ...form, wa: e.target.value })} />
              <span className="lbl">Catatan</span>
              <input value={form.catatan} onChange={(e) => setForm({ ...form, catatan: e.target.value })} placeholder="Opsional" />

              <button
                className="btn"
                style={{ marginTop: 14 }}
                disabled={hasConflict || submitting || form.nama.trim().length < 2}
                onClick={handleBook}
              >
                {submitting ? "Menyimpan..." : "Booking Sekarang"}
              </button>
              <p className="mono" style={{ fontSize: 11, color: "#64748b", marginTop: 8 }}>
                Status awal booking: <b>menunggu_pembayaran</b>. Pembayaran dikonfirmasi oleh petugas.
              </p>
            </>
          )}
        </aside>
      </div>
    </div>
  );
}

function RiwayatPenyewa({ user, initialBookingId, onGoJadwal }) {
  const [data, setData] = useState({ items: [], total: 0, page: 1, totalPages: 1 });
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState("semua");
  const [q, setQ] = useState("");
  const [selectedId, setSelectedId] = useState(initialBookingId || "");
  const limit = 8;

  const loadBookings = useCallback(async () => {
    try {
      const res = await bookingsApi.list({
        userId: user.id,
        page,
        limit,
        status,
        q,
      });
      setData(res);
      if (initialBookingId && res.items.some((b) => b.id === initialBookingId)) {
        setSelectedId(initialBookingId);
      } else if (res.items.length && !res.items.some((b) => b.id === selectedId)) {
        setSelectedId(res.items[0].id);
      }
    } catch (error) {
      alert(error.message);
    }
  }, [user.id, page, status, q, initialBookingId]);

  useEffect(() => {
    loadBookings();
  }, [loadBookings]);

  const selected = data.items.find((b) => b.id === selectedId) || data.items[0] || null;

  const handleCancel = async (booking) => {
    if (booking.st !== "menunggu_pembayaran") {
      return alert("Hanya booking dengan status menunggu_pembayaran yang dapat dibatalkan.");
    }
    if (!confirm(`Batalkan booking ${booking.id}?`)) return;
    try {
      await bookingsApi.update(booking.id, {
        st: "batal",
        via: "Dibatalkan oleh penyewa",
        actor: `${user.nama} (@${user.username})`,
        actorRole: "penyewa",
        actorId: user.id,
      });
      loadBookings();
    } catch (error) {
      alert(error.message);
    }
  };

  return (
    <div className="wrap">
      <div className="bar noprint" style={{ marginBottom: 16 }}>
        <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
          {[
            ["semua", "Semua"],
            ["menunggu_pembayaran", "Menunggu Pembayaran"],
            ["lunas", "Lunas"],
            ["selesai", "Selesai"],
            ["batal", "Batal"],
          ].map(([k, label]) => (
            <button
              key={k}
              className={"tab" + (status === k ? " on" : "")}
              style={{ flex: "none", padding: "8px 12px" }}
              onClick={() => {
                setStatus(k);
                setPage(1);
              }}
            >
              {label}
            </button>
          ))}
        </div>
        <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
          <input
            style={{ maxWidth: 220 }}
            placeholder="Cari kode / lapangan..."
            value={q}
            onChange={(e) => {
              setQ(e.target.value);
              setPage(1);
            }}
          />
          <button className="btn" style={{ width: "auto", padding: "9px 14px" }} onClick={onGoJadwal}>
            + Booking Baru
          </button>
        </div>
      </div>

      {data.items.length === 0 ? (
        <div className="card">
          <h2>Belum ada riwayat booking</h2>
          <p style={{ color: "#64748b", margin: "8px 0 16px" }}>
            Silakan pilih jadwal lapangan untuk membuat reservasi baru.
          </p>
          <button className="btn" style={{ width: "auto" }} onClick={onGoJadwal}>
            Lihat Jadwal Lapangan
          </button>
        </div>
      ) : (
        <div style={{ display: "grid", gridTemplateColumns: "minmax(280px, 400px) 1fr", gap: 20 }}>
          <div className="noprint">
            {data.items.map((b) => {
              const stInfo = STATUS_INFO[b.st] || STATUS_INFO.menunggu_pembayaran;
              return (
                <div
                  key={b.id}
                  className={"item" + (selected?.id === b.id ? " on" : "") + (b.st === "batal" ? " x" : "")}
                  onClick={() => setSelectedId(b.id)}
                >
                  <div className="row">
                    <b>#{b.id}</b>
                    <span className="bx">{stInfo.label}</span>
                  </div>
                  <h3 style={{ margin: "6px 0" }}>{b.court}</h3>
                  <div className="mono" style={{ fontSize: 12 }}>
                    {formatDateId(b.date)} · {b.time}
                  </div>
                  <div className="row" style={{ marginTop: 6 }}>
                    <span>{b.durationHours} jam</span>
                    <b>{rp(b.total)}</b>
                  </div>
                </div>
              );
            })}

            <div className="row" style={{ alignItems: "center", marginTop: 10 }}>
              <button
                className="btn o"
                style={{ width: "auto", padding: "8px 12px" }}
                disabled={page <= 1}
                onClick={() => setPage((p) => p - 1)}
              >
                ← Sebelumnya
              </button>
              <span className="mono" style={{ fontSize: 12 }}>
                Hal {data.page} / {data.totalPages} ({data.total} data)
              </span>
              <button
                className="btn o"
                style={{ width: "auto", padding: "8px 12px" }}
                disabled={page >= data.totalPages}
                onClick={() => setPage((p) => p + 1)}
              >
                Berikutnya →
              </button>
            </div>
          </div>

          <div>
            <BuktiBooking booking={selected} onCancel={handleCancel} />
          </div>
        </div>
      )}
    </div>
  );
}

export default function App() {
  const [session, setSession] = useState(readSession);
  const [courts, setCourts] = useState([]);
  const [sportTypes, setSportTypes] = useState([]);
  const [lastBookingId, setLastBookingId] = useState("");
  const [askLogout, setAskLogout] = useState(false);

  const user = session?.user || null;
  const page = session?.page || "jadwal";

  const refreshMasterData = useCallback(async () => {
    try {
      const [cs, sts] = await Promise.all([courtsApi.all(), sportTypesApi.all()]);
      setCourts(cs);
      setSportTypes(sts);
    } catch (error) {
      alert(error.message);
    }
  }, []);

  useEffect(() => {
    if (user) refreshMasterData();
  }, [user, refreshMasterData]);

  useEffect(() => {
    document.body.dataset.role = user?.role || "penyewa";
  }, [user]);

  const handleLogin = (loggedUser) => {
    const defaultPage =
      loggedUser.role === "admin" ? "admin" : loggedUser.role === "petugas" ? "petugas" : "jadwal";
    const next = { user: loggedUser, page: defaultPage };
    saveSession(next);
    setSession(next);
  };

  const handleLogout = () => {
    setAskLogout(false);
    saveSession(null);
    setSession(null);
  };

  const setPage = (nextPage) => {
    if (!session) return;
    const next = { ...session, page: nextPage };
    saveSession(next);
    setSession(next);
  };

  if (!user) return <Login onLogin={handleLogin} />;

  // ── Sanitasi: paksa halaman sesuai role (cegah tamper localStorage) ──
  // Admin → hanya boleh di "admin"
  if (user.role === "admin" && page !== "admin") {
    // Admin yang sedang di halaman lain → kembalikan ke admin
    // (kecuali tidak ada state lain yang valid untuk admin)
    const forcedNext = { ...session, page: "admin" };
    saveSession(forcedNext);
    setSession(forcedNext);
    return null;
  }
  // Petugas → hanya boleh di "petugas"
  if (user.role === "petugas" && page !== "petugas") {
    const forcedNext = { ...session, page: "petugas" };
    saveSession(forcedNext);
    setSession(forcedNext);
    return null;
  }
  // Penyewa → hanya boleh di "jadwal" / "riwayat" / "bukti"
  if (user.role === "penyewa" && !["jadwal", "riwayat", "bukti"].includes(page)) {
    const forcedNext = { ...session, page: "jadwal" };
    saveSession(forcedNext);
    setSession(forcedNext);
    return null;
  }

  if (user.role === "admin" && page === "admin") {
    return (
      <Admin
        user={user}
        onDataChanged={refreshMasterData}
        onLogout={handleLogout}
      />
    );
  }

  if (user.role === "petugas" && page === "petugas") {
    return (
      <Petugas
        user={user}
        courts={courts}
        onLogout={handleLogout}
      />
    );
  }

  return (
    <>
      <nav className="pnav noprint">
        <div className="pbrand"><span className="plogo">⚽</span>DE<b>LAPANGS</b></div>
        <div className="plinks">
          <button className={page === "jadwal" ? "on" : ""} onClick={() => setPage("jadwal")}>
            Jadwal &amp; Booking
          </button>
          <button className={page === "riwayat" ? "on" : ""} onClick={() => setPage("riwayat")}>
            Riwayat &amp; Bukti Booking
          </button>
        </div>
        <div className="puser">
          {(user.role === "admin" || user.role === "petugas") && (
            <button
              className="btn o"
              style={{ width: "auto", padding: "7px 12px" }}
              onClick={() => setPage(user.role)}
            >
              Kembali ke {user.role}
            </button>
          )}
          <span className="pav">{(user.nama || "U")[0].toUpperCase()}</span>
          <span className="pname">{user.nama} (@{user.username})</span>
          <button className="pout" onClick={() => setAskLogout(true)}>
            Keluar
          </button>
        </div>
      </nav>

      {page === "riwayat" ? (
        <RiwayatPenyewa
          user={user}
          initialBookingId={lastBookingId}
          onGoJadwal={() => setPage("jadwal")}
        />
      ) : (
        <Jadwal
          user={user}
          courts={courts}
          sportTypes={sportTypes}
          onBooked={(created) => {
            setLastBookingId(created.id);
            setPage("riwayat");
          }}
        />
      )}

      {askLogout && (
        <div className="pmodal" onClick={() => setAskLogout(false)}>
          <div className="pbox" onClick={(e) => e.stopPropagation()}>
            <div className="pico">👋</div>
            <h2>Yakin ingin keluar?</h2>
            <p>Anda dapat masuk kembali kapan saja menggunakan username dan kata sandi Anda.</p>
            <div className="two">
              <button className="btn o" onClick={() => setAskLogout(false)}>Batal</button>
              <button className="btn pdanger" onClick={handleLogout}>Ya, keluar</button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
