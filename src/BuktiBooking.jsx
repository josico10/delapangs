import { formatDateId } from "../shared/pricing.mjs";

const rp = (n) => "Rp " + Number(n || 0).toLocaleString("id-ID");

export const STATUS_INFO = {
  menunggu_pembayaran: { label: "Menunggu Pembayaran", badge: "⏳ MENUNGGU PEMBAYARAN" },
  lunas: { label: "Lunas", badge: "✅ LUNAS" },
  selesai: { label: "Selesai", badge: "🏁 SELESAI" },
  batal: { label: "Batal", badge: "❌ BATAL" },
};

function Qr({ seed }) {
  const s = seed || "DELAPANGS";
  const cells = Array.from(
    { length: 81 },
    (_, i) => ((i * 7 + s.length * 13 + s.charCodeAt(i % s.length)) % 3) !== 0
  );
  return (
    <div className="qr">
      {cells.map((on, i) => (
        <i key={i} style={{ background: on ? "var(--pri)" : "#fff" }} />
      ))}
    </div>
  );
}

export default function BuktiBooking({ booking, onCancel, onClose }) {
  if (!booking) return null;
  const info = STATUS_INFO[booking.st] || STATUS_INFO.menunggu_pembayaran;
  const canCancel = typeof onCancel === "function" && booking.st === "menunggu_pembayaran";

  return (
    <div className="card print-area" style={{ padding: 0, overflow: "hidden" }}>
      <div style={{ background: "var(--pri)", color: "#fff", padding: 20 }}>
        <div className="mono" style={{ fontSize: 11, opacity: 0.9 }}>
          DELAPANGS // BUKTI RESERVASI LAPANGAN
        </div>
        <div className="row" style={{ alignItems: "center", marginTop: 4 }}>
          <h1 style={{ color: "#fff", fontSize: 24 }}>BUKTI BOOKING</h1>
          <span className="tag" style={{ background: "#fff", color: "var(--pri)" }}>
            {info.badge}
          </span>
        </div>
      </div>

      <div style={{ padding: 24, display: "grid", gridTemplateColumns: "180px 1fr", gap: 20 }}>
        <div style={{ background: "var(--soft)", padding: 12, textAlign: "center", borderRadius: 10 }}>
          <b className="lbl" style={{ marginTop: 0 }}>Kode Booking</b>
          <Qr seed={booking.id} />
          <div className="mono" style={{ fontWeight: 700, fontSize: 14 }}>{booking.id}</div>
        </div>

        <div>
          <span className="lbl" style={{ marginTop: 0 }}>Detail Reservasi</span>
          <h2 style={{ marginBottom: 10 }}>{booking.court}</h2>
          <div className="row"><span>Kode Booking</span><b>{booking.id}</b></div>
          <div className="row"><span>Nama Penyewa</span><b>{booking.nama}</b></div>
          {booking.wa && <div className="row"><span>No. WhatsApp</span><b>{booking.wa}</b></div>}
          <div className="row"><span>Tanggal</span><b>{formatDateId(booking.date)} ({booking.date})</b></div>
          <div className="row"><span>Jam</span><b>{booking.time} ({booking.durationHours || 1} jam)</b></div>
          <div className="row"><span>Status</span><b>{info.label}</b></div>
          <div className="row"><span>Keterangan</span><b>{booking.via || "-"}</b></div>
          {booking.catatan && <div className="row"><span>Catatan</span><b>{booking.catatan}</b></div>}
          <div className="row total"><span>Total Biaya</span><span>{rp(booking.total)}</span></div>
        </div>
      </div>

      <div className="noprint" style={{ padding: "0 24px 24px", display: "flex", gap: 10, flexWrap: "wrap" }}>
        <button className="btn" style={{ width: "auto" }} onClick={() => window.print()}>
          🖨 Cetak Bukti Booking
        </button>
        {canCancel && (
          <button
            className="btn o"
            style={{ width: "auto", color: "#e11d48", borderColor: "#fda4af" }}
            onClick={() => onCancel(booking)}
          >
            Batalkan Booking
          </button>
        )}
        {onClose && (
          <button className="btn o" style={{ width: "auto", marginLeft: "auto" }} onClick={onClose}>
            Tutup
          </button>
        )}
      </div>
    </div>
  );
}
