import { useState, useEffect, useCallback } from "react";
import { bookingsApi, usersApi } from "./api.js";
import BuktiBooking, { STATUS_INFO } from "./BuktiBooking.jsx";
import {
  calculateBookingPrice,
  formatDateId,
  formatHour,
  todayIso,
} from "../shared/pricing.mjs";

const rp = (n) => "Rp " + Number(n || 0).toLocaleString("id-ID");

function DaftarBooking({ user, onOpenReceipt }) {
  const [data, setData] = useState({ items: [], total: 0, page: 1, totalPages: 1 });
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState("semua");
  const [q, setQ] = useState("");
  const [payOpen, setPayOpen] = useState(null);
  const [cash, setCash] = useState("");
  const limit = 10;

  const load = useCallback(async () => {
    try {
      const res = await bookingsApi.list({ page, limit, status, q });
      setData(res);
    } catch (error) {
      alert(error.message);
    }
  }, [page, status, q]);

  useEffect(() => {
    load();
  }, [load]);

  const updateStatus = async (booking, nextSt, viaText) => {
    try {
      await bookingsApi.update(booking.id, {
        st: nextSt,
        via: viaText,
        actor: `${user.nama} (@${user.username})`,
        actorRole: "petugas",
        actorId: user.id,
      });
      setPayOpen(null);
      setCash("");
      load();
    } catch (error) {
      alert(error.message);
    }
  };

  return (
    <>
      <h1 style={{ fontSize: 32 }}>Daftar Booking &amp; Kasir</h1>
      <p style={{ color: "#64748b", marginBottom: 16 }}>
        Konfirmasi pembayaran, batalkan booking, atau tandai booking selesai (ditampilkan dengan LIMIT {limit}/halaman).
      </p>

      <div style={{ display: "flex", gap: 10, flexWrap: "wrap", marginBottom: 12 }}>
        <input
          style={{ maxWidth: 320 }}
          placeholder="Cari kode booking, nama, atau lapangan..."
          value={q}
          onChange={(e) => {
            setQ(e.target.value);
            setPage(1);
          }}
        />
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
              style={{ flex: "none", padding: "8px 14px" }}
              onClick={() => {
                setStatus(k);
                setPage(1);
              }}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {data.items.map((x) => {
        const info = STATUS_INFO[x.st] || STATUS_INFO.menunggu_pembayaran;
        return (
          <div className="panel" key={x.id} style={{ marginBottom: 12 }}>
            <div className="row" style={{ flexWrap: "wrap", gap: 12, alignItems: "center" }}>
              <div>
                <b style={{ fontSize: 17 }}>{x.nama}</b> <span className="bx">#{x.id}</span>
                <div style={{ color: "#64748b", marginTop: 2 }}>
                  {x.court} • {formatDateId(x.date)} ({x.time}) • {x.durationHours} jam
                  {x.wa ? ` • ${x.wa}` : ""}
                </div>
              </div>
              <div style={{ textAlign: "right" }}>
                <b style={{ fontSize: 20 }}>{rp(x.total)}</b>
                <div>{info.badge}</div>
              </div>
            </div>

            {x.st === "menunggu_pembayaran" && payOpen === x.id && (
              <div style={{ marginTop: 12, background: "var(--soft)", borderRadius: 10, padding: 14 }}>
                <span className="lbl" style={{ marginTop: 0 }}>Uang Diterima (Tunai)</span>
                <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                  <input
                    style={{ maxWidth: 220 }}
                    value={cash}
                    onChange={(e) => setCash(e.target.value.replace(/\D/g, ""))}
                    placeholder={String(x.total)}
                  />
                  <button className="btn o" style={{ width: "auto" }} onClick={() => setCash(String(x.total))}>
                    Uang Pas
                  </button>
                </div>
                <p style={{ margin: "10px 0" }}>
                  Kembalian: <b>{rp(Math.max(0, Number(cash || 0) - x.total))}</b>
                </p>
                <div style={{ display: "flex", gap: 8 }}>
                  <button
                    className="btn"
                    style={{ width: "auto" }}
                    disabled={Number(cash || 0) < x.total}
                    onClick={() => updateStatus(x, "lunas", `Lunas di kasir (petugas: ${user.nama})`)}
                  >
                    ✓ Konfirmasi Pembayaran (Lunas)
                  </button>
                  <button className="btn o" style={{ width: "auto" }} onClick={() => setPayOpen(null)}>
                    Tutup
                  </button>
                </div>
              </div>
            )}

            <div style={{ display: "flex", gap: 8, marginTop: 12, flexWrap: "wrap" }}>
              {x.st === "menunggu_pembayaran" && payOpen !== x.id && (
                <>
                  <button
                    className="btn"
                    style={{ width: "auto" }}
                    onClick={() => {
                      setPayOpen(x.id);
                      setCash(String(x.total));
                    }}
                  >
                    Konfirmasi Pembayaran
                  </button>
                  <button
                    className="btn o"
                    style={{ width: "auto", color: "#e11d48", borderColor: "#fda4af" }}
                    onClick={() =>
                      confirm(`Batalkan booking ${x.id}?`) &&
                      updateStatus(x, "batal", `Dibatalkan oleh petugas (${user.nama})`)
                    }
                  >
                    Batalkan Booking
                  </button>
                </>
              )}
              {x.st === "lunas" && (
                <button
                  className="btn"
                  style={{ width: "auto" }}
                  onClick={() => updateStatus(x, "selesai", `Sesi selesai (${user.nama})`)}
                >
                  🏁 Tandai Selesai
                </button>
              )}
              <button className="btn o" style={{ width: "auto" }} onClick={() => onOpenReceipt(x)}>
                🖨 Bukti Booking
              </button>
            </div>
          </div>
        );
      })}

      {!data.items.length && <div className="panel">Tidak ada data booking.</div>}

      <div className="row" style={{ alignItems: "center", marginTop: 14 }}>
        <button
          className="btn o"
          style={{ width: "auto", padding: "8px 14px" }}
          disabled={page <= 1}
          onClick={() => setPage((p) => p - 1)}
        >
          ← Sebelumnya
        </button>
        <span className="mono" style={{ fontSize: 12 }}>
          Halaman {data.page} dari {data.totalPages} ({data.total} total booking)
        </span>
        <button
          className="btn o"
          style={{ width: "auto", padding: "8px 14px" }}
          disabled={page >= data.totalPages}
          onClick={() => setPage((p) => p + 1)}
        >
          Berikutnya →
        </button>
      </div>
    </>
  );
}

function BookingUntukPenyewa({ user, courts, onCreated }) {
  const activeCourts = courts.filter((c) => c.status === "aktif");
  const [penyewaList, setPenyewaList] = useState([]);
  const [selectedUserId, setSelectedUserId] = useState("");
  const [courtId, setCourtId] = useState(activeCourts[0]?.id || "");
  const [date, setDate] = useState(todayIso);
  const [startHour, setStartHour] = useState(7);
  const [endHour, setEndHour] = useState(8);
  const [nama, setNama] = useState("");
  const [wa, setWa] = useState("");
  const [catatan, setCatatan] = useState("");
  const [payNow, setPayNow] = useState(true);
  const [cash, setCash] = useState("");
  const [slots, setSlots] = useState([]);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    usersApi.all({ role: "penyewa" }).then(setPenyewaList).catch((e) => alert(e.message));
  }, []);

  useEffect(() => {
    if (!courtId && activeCourts.length) {
      setCourtId(activeCourts[0].id);
      setStartHour(activeCourts[0].openHour);
      setEndHour(Math.min(activeCourts[0].closeHour, activeCourts[0].openHour + 1));
    }
  }, [activeCourts, courtId]);

  const court = activeCourts.find((c) => c.id === courtId) || null;

  useEffect(() => {
    if (!courtId || !date) return;
    bookingsApi.slots({ date, courtId }).then(setSlots).catch((e) => alert(e.message));
  }, [date, courtId]);

  const handleSelectPenyewa = (uid) => {
    setSelectedUserId(uid);
    const found = penyewaList.find((u) => u.id === uid);
    if (found) {
      setNama(found.nama);
      setWa(found.wa || "");
    }
  };

  const isBusy = (h) => {
    if (!court) return false;
    if (court.mtnc?.includes(h)) return true;
    return slots.some((s) => h >= s.startHour && h < s.endHour);
  };

  const hours = court
    ? Array.from({ length: Math.max(0, court.closeHour - court.openHour) }, (_, i) => court.openHour + i)
    : [];

  const hasConflict = (() => {
    if (!court || endHour <= startHour) return true;
    for (let h = startHour; h < endHour; h += 1) {
      if (isBusy(h)) return true;
    }
    return false;
  })();

  const calc = calculateBookingPrice(court, date, startHour, endHour);
  const canSubmit =
    court &&
    nama.trim().length >= 2 &&
    !hasConflict &&
    (!payNow || Number(cash || 0) >= calc.total) &&
    !submitting;

  const submit = async () => {
    setSubmitting(true);
    try {
      const created = await bookingsApi.create({
        userId: selectedUserId || null,
        courtId: court.id,
        nama: nama.trim(),
        wa: wa.trim(),
        date,
        startHour,
        endHour,
        st: payNow ? "lunas" : "menunggu_pembayaran",
        via: payNow
          ? `Tunai di kasir (dibuat petugas: ${user.nama})`
          : `Booking oleh petugas (${user.nama}) — menunggu bayar`,
        catatan: catatan.trim(),
        actor: `${user.nama} (@${user.username})`,
        actorRole: "petugas",
      });
      onCreated(created);
    } catch (error) {
      alert(error.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <h1 style={{ fontSize: 32 }}>Buat Booking atas Nama Penyewa</h1>
      <p style={{ color: "#64748b", marginBottom: 16 }}>
        Pilih akun penyewa atau isi nama tamu langsung, pilih jadwal, dan hitung tarif otomatis.
      </p>

      <div className="grid" style={{ gridTemplateColumns: "1fr 360px" }}>
        <div className="panel">
          <h2>Data Pemesan &amp; Jadwal</h2>

          <span className="lbl">Pilih Akun Penyewa Terdaftar (opsional)</span>
          <select
            value={selectedUserId}
            onChange={(e) => handleSelectPenyewa(e.target.value)}
            style={{ width: "100%", padding: 10 }}
          >
            <option value="">-- Tamu Walk-in / Ketik Manual --</option>
            {penyewaList.map((u) => (
              <option key={u.id} value={u.id}>
                {u.nama} (@{u.username}) {u.wa ? `- ${u.wa}` : ""}
              </option>
            ))}
          </select>

          <div className="two">
            <div>
              <span className="lbl">Nama Penyewa *</span>
              <input value={nama} onChange={(e) => setNama(e.target.value)} placeholder="Nama penyewa / tim" />
            </div>
            <div>
              <span className="lbl">No. WhatsApp</span>
              <input value={wa} onChange={(e) => setWa(e.target.value)} placeholder="0812..." />
            </div>
            <div>
              <span className="lbl">Lapangan *</span>
              <select
                value={courtId}
                onChange={(e) => {
                  const next = activeCourts.find((c) => c.id === e.target.value);
                  setCourtId(e.target.value);
                  if (next) {
                    setStartHour(next.openHour);
                    setEndHour(Math.min(next.closeHour, next.openHour + 1));
                  }
                }}
                style={{ width: "100%", padding: 10 }}
              >
                {activeCourts.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} ({c.sport})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <span className="lbl">Tanggal *</span>
              <input type="date" value={date} onChange={(e) => e.target.value && setDate(e.target.value)} />
            </div>
            <div>
              <span className="lbl">Jam Mulai</span>
              <select
                value={startHour}
                onChange={(e) => {
                  const s = Number(e.target.value);
                  setStartHour(s);
                  if (endHour <= s && court) setEndHour(Math.min(court.closeHour, s + 1));
                }}
                style={{ width: "100%", padding: 10 }}
              >
                {hours.map((h) => (
                  <option key={h} value={h}>{formatHour(h)}</option>
                ))}
              </select>
            </div>
            <div>
              <span className="lbl">Jam Selesai</span>
              <select
                value={endHour}
                onChange={(e) => setEndHour(Number(e.target.value))}
                style={{ width: "100%", padding: 10 }}
              >
                {court &&
                  Array.from({ length: Math.max(0, court.closeHour - startHour) }, (_, i) => startHour + i + 1).map(
                    (h) => (
                      <option key={h} value={h}>{formatHour(h)}</option>
                    )
                  )}
              </select>
            </div>
          </div>

          <span className="lbl">Ketersediaan Slot ({formatDateId(date)})</span>
          <div className="slots" style={{ gridTemplateColumns: "repeat(auto-fill,minmax(84px,1fr))" }}>
            {hours.map((h) => {
              const busy = isBusy(h);
              const picked = h >= startHour && h < endHour;
              return (
                <div
                  key={h}
                  className={"slot " + (busy ? "b" : picked ? "s" : "")}
                  onClick={() => {
                    if (busy || !court) return;
                    setStartHour(h);
                    setEndHour(Math.min(court.closeHour, h + 1));
                  }}
                >
                  <b>{formatHour(h)}</b>
                  <small>{busy ? "TERISI" : picked ? "DIPILIH" : "KOSONG"}</small>
                </div>
              );
            })}
          </div>
          {hasConflict && (
            <p style={{ color: "#e11d48" }}>Rentang jam yang dipilih bentrok atau sedang maintenance.</p>
          )}

          <span className="lbl">Catatan</span>
          <input value={catatan} onChange={(e) => setCatatan(e.target.value)} placeholder="Opsional" />
        </div>

        <div className="panel" style={{ alignSelf: "start" }}>
          <h2>Rincian Biaya</h2>
          <div className="row"><span>Kategori Hari</span><b>{calc.isWeekend ? "Weekend" : "Weekday"}</b></div>
          <div className="row"><span>Durasi</span><b>{calc.duration} jam</b></div>
          {calc.dayHours > 0 && (
            <div className="row"><span>Siang ({calc.dayHours} jam)</span><b>{rp(calc.daySubtotal)}</b></div>
          )}
          {calc.nightHours > 0 && (
            <div className="row"><span>Malam ({calc.nightHours} jam)</span><b>{rp(calc.nightSubtotal)}</b></div>
          )}
          <div className="row total"><span>Total</span><span>{rp(calc.total)}</span></div>

          <span className="lbl">Status Pembayaran Awal</span>
          <div className="seg" style={{ marginTop: 6 }}>
            <button type="button" className={payNow ? "on" : ""} onClick={() => setPayNow(true)}>
              Bayar Lunas Sekarang
            </button>
            <button type="button" className={!payNow ? "on" : ""} onClick={() => setPayNow(false)}>
              Menunggu Bayar
            </button>
          </div>

          {payNow && (
            <>
              <span className="lbl">Uang Diterima</span>
              <div style={{ display: "flex", gap: 6 }}>
                <input
                  value={cash}
                  onChange={(e) => setCash(e.target.value.replace(/\D/g, ""))}
                  placeholder={String(calc.total)}
                />
                <button className="btn o" style={{ width: "auto" }} onClick={() => setCash(String(calc.total))}>
                  Pas
                </button>
              </div>
              <p style={{ margin: "10px 0" }}>
                Kembalian: <b>{rp(Math.max(0, Number(cash || 0) - calc.total))}</b>
              </p>
            </>
          )}

          <button className="btn" disabled={!canSubmit} onClick={submit}>
            {submitting ? "Menyimpan..." : "Simpan Booking & Lihat Bukti"}
          </button>
        </div>
      </div>
    </>
  );
}

function CheckIn({ courts, onOpenReceipt }) {
  const [code, setCode] = useState("");
  const [results, setResults] = useState(null);

  const search = async () => {
    if (!code.trim()) return;
    try {
      const res = await bookingsApi.list({ q: code.trim(), limit: 5 });
      setResults(res.items);
    } catch (error) {
      alert(error.message);
    }
  };

  return (
    <>
      <h1 style={{ fontSize: 32 }}>Check-in &amp; Status Lapangan</h1>
      <p style={{ color: "#64748b", marginBottom: 16 }}>
        Cari kode booking atau nama penyewa untuk verifikasi tiket sebelum masuk lapangan.
      </p>

      <div className="panel" style={{ marginBottom: 20 }}>
        <h2>Cek Tiket Penyewa</h2>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 8 }}>
          <input
            style={{ maxWidth: 320 }}
            placeholder="Kode booking atau nama penyewa..."
            value={code}
            onChange={(e) => setCode(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && search()}
          />
          <button className="btn" style={{ width: "auto" }} onClick={search}>Cari Tiket</button>
        </div>

        {results && results.length === 0 && <p style={{ marginTop: 12 }}>Tiket tidak ditemukan.</p>}
        {results &&
          results.map((r) => (
            <div key={r.id} style={{ marginTop: 12, background: "var(--soft)", borderRadius: 10, padding: 14 }}>
              <div className="row" style={{ alignItems: "center" }}>
                <div>
                  <b style={{ fontSize: 16 }}>{r.nama}</b> <span className="bx">#{r.id}</span>
                  <div style={{ color: "#64748b" }}>{r.court} • {r.date} • {r.time}</div>
                </div>
                <button className="btn o" style={{ width: "auto" }} onClick={() => onOpenReceipt(r)}>
                  Lihat Bukti
                </button>
              </div>
              <p style={{ marginTop: 6 }}>
                Status: <b>{(STATUS_INFO[r.st] || STATUS_INFO.menunggu_pembayaran).badge}</b>
              </p>
            </div>
          ))}
      </div>

      <h2 style={{ marginBottom: 12 }}>Daftar Lapangan Terdaftar</h2>
      <div className="stats" style={{ gridTemplateColumns: "repeat(auto-fill,minmax(280px,1fr))" }}>
        {courts.map((c) => (
          <div className="panel" key={c.id}>
            <div className="row">
              <b>{c.name}</b>
              <span className="bx">{c.status}</span>
            </div>
            <p style={{ color: "#64748b", fontSize: 12, marginTop: 6 }}>
              {c.sport} • {formatHour(c.openHour)} - {formatHour(c.closeHour)} (lampu {formatHour(c.lampStartHour)})
            </p>
          </div>
        ))}
      </div>
    </>
  );
}

export default function Petugas({ user, courts, onLogout }) {
  const [tab, setTab] = useState("antrean");
  const [receipt, setReceipt] = useState(null);

  const NAV = [
    ["antrean", "💵 Daftar Booking"],
    ["walkin", "📝 Booking Penyewa"],
    ["checkin", "✅ Check-in Lapangan"],
  ];

  return (
    <div className="op">
      <aside className="side noprint">
        <h2 style={{ padding: 20 }}>PETUGAS</h2>
        <nav style={{ flex: 1 }}>
          {NAV.map(([k, n]) => (
            <button
              key={k}
              className={tab === k && !receipt ? "on" : ""}
              onClick={() => {
                setReceipt(null);
                setTab(k);
              }}
            >
              <span>{n}</span>
            </button>
          ))}
        </nav>
        <div style={{ padding: 20, borderTop: "1px solid rgba(255,255,255,.2)" }}>
          <span className="lbl" style={{ margin: 0 }}>Masuk sebagai</span>
          <b>{user.nama} (@{user.username})</b>
        </div>
      </aside>

      <div className="mainc">
        <header className="top noprint">
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <span style={{ fontWeight: 700, fontSize: 18, color: "#166534" }}>⚽ DELAPANGS</span>
            <span
              style={{
                background: "#0f766e",
                color: "#fff",
                borderRadius: 6,
                padding: "3px 10px",
                fontSize: 12,
                fontWeight: 700,
                letterSpacing: 1,
              }}
            >
              PETUGAS
            </span>
          </div>
          <span style={{ marginLeft: "auto", color: "#64748b", fontSize: 14 }}>
            {user.nama} (@{user.username})
          </span>
          <button
            className="btn o"
            style={{ width: "auto", padding: 8, color: "#e11d48", borderColor: "#fda4af" }}
            onClick={onLogout}
          >
            Keluar
          </button>
        </header>

        <div className="pad">
          {receipt ? (
            <BuktiBooking booking={receipt} onClose={() => setReceipt(null)} />
          ) : (
            <>
              {tab === "antrean" && <DaftarBooking user={user} onOpenReceipt={setReceipt} />}
              {tab === "walkin" && (
                <BookingUntukPenyewa
                  user={user}
                  courts={courts}
                  onCreated={(created) => {
                    setReceipt(created);
                    setTab("antrean");
                  }}
                />
              )}
              {tab === "checkin" && <CheckIn courts={courts} onOpenReceipt={setReceipt} />}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
