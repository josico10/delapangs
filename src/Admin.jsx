import { useState, useEffect, useCallback } from "react";
import { courtsApi, sportTypesApi, usersApi, reportsApi } from "./api.js";
import { formatHour, todayIso } from "../shared/pricing.mjs";

const rp = (n) => "Rp " + Number(n || 0).toLocaleString("id-ID");

function monthStartIso() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-01`;
}

function emptyCourt(defaultSport = "futsal") {
  return {
    name: "",
    sport: defaultSport,
    spec: "",
    openHour: 7,
    closeHour: 22,
    lampStartHour: 17,
    status: "aktif",
    weekdayDayPrice: "",
    weekdayNightPrice: "",
    weekendDayPrice: "",
    weekendNightPrice: "",
    img: "",
  };
}

function Lapangan({ onDataChanged }) {
  const [courts, setCourts] = useState([]);
  const [types, setTypes] = useState([]);
  const [filterSport, setFilterSport] = useState("semua");
  const [form, setForm] = useState(null);
  const [newTypeName, setNewTypeName] = useState("");
  const [editingType, setEditingType] = useState(null);

  const loadAll = useCallback(async () => {
    try {
      const [cs, sts] = await Promise.all([courtsApi.all(), sportTypesApi.all()]);
      setCourts(cs);
      setTypes(sts);
    } catch (error) {
      alert(error.message);
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const typeMap = Object.fromEntries(types.map((t) => [t.id, t.nama]));
  const list = courts.filter((c) => filterSport === "semua" || c.sport === filterSport);
  const setField = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const saveCourt = async () => {
    if (!form.name.trim()) return alert("Nama lapangan wajib diisi.");
    const payload = {
      ...form,
      openHour: Number(form.openHour),
      closeHour: Number(form.closeHour),
      lampStartHour: Number(form.lampStartHour),
      weekdayDayPrice: Number(form.weekdayDayPrice || 0),
      weekdayNightPrice: Number(form.weekdayNightPrice || 0),
      weekendDayPrice: Number(form.weekendDayPrice || 0),
      weekendNightPrice: Number(form.weekendNightPrice || 0),
    };
    try {
      if (form.id) await courtsApi.update(form.id, payload);
      else await courtsApi.create(payload);
      setForm(null);
      await loadAll();
      onDataChanged?.();
    } catch (error) {
      alert(error.message);
    }
  };

  const addType = async () => {
    if (!newTypeName.trim()) return;
    try {
      await sportTypesApi.create({ nama: newTypeName.trim() });
      setNewTypeName("");
      await loadAll();
      onDataChanged?.();
    } catch (error) {
      alert(error.message);
    }
  };

  const saveEditType = async () => {
    if (!editingType?.nama?.trim()) return;
    try {
      await sportTypesApi.update(editingType.id, { nama: editingType.nama.trim() });
      setEditingType(null);
      await loadAll();
      onDataChanged?.();
    } catch (error) {
      alert(error.message);
    }
  };

  const removeType = async (t) => {
    if (!confirm(`Hapus jenis lapangan "${t.nama}"?`)) return;
    try {
      await sportTypesApi.remove(t.id);
      await loadAll();
      onDataChanged?.();
    } catch (error) {
      alert(error.message);
    }
  };

  const hoursList = Array.from({ length: 24 }, (_, i) => i);

  return (
    <>
      <div className="row" style={{ flexWrap: "wrap", gap: 12 }}>
        <div>
          <h1 style={{ fontSize: 32 }}>Kelola Jenis, Lapangan &amp; Tarif</h1>
          <p style={{ color: "#64748b" }}>
            Atur jenis lapangan, jam operasional, jam mulai lampu, status, gambar, dan tarif Weekday/Weekend &amp; Siang/Malam.
          </p>
        </div>
        <button
          className="btn"
          style={{ width: "auto" }}
          onClick={() => setForm(emptyCourt(types[0]?.id || "futsal"))}
        >
          + Tambah Lapangan
        </button>
      </div>

      {form && (
        <div className="panel" style={{ margin: "16px 0", border: "2px solid var(--pri)" }}>
          <h2>{form.id ? "Edit Lapangan" : "Tambah Lapangan Baru"}</h2>
          <div className="two">
            <div>
              <span className="lbl">Nama Lapangan *</span>
              <input value={form.name} onChange={setField("name")} placeholder="Contoh: Arena Futsal Pro A" />
            </div>
            <div>
              <span className="lbl">Jenis Lapangan *</span>
              <select value={form.sport} onChange={setField("sport")} style={{ width: "100%", padding: 10 }}>
                {types.map((t) => (
                  <option key={t.id} value={t.id}>{t.nama}</option>
                ))}
              </select>
            </div>
            <div>
              <span className="lbl">Status Lapangan</span>
              <select value={form.status} onChange={setField("status")} style={{ width: "100%", padding: 10 }}>
                <option value="aktif">Aktif</option>
                <option value="nonaktif">Nonaktif</option>
              </select>
            </div>
            <div>
              <span className="lbl">Jam Mulai Lampu (Malam)</span>
              <select value={form.lampStartHour} onChange={setField("lampStartHour")} style={{ width: "100%", padding: 10 }}>
                {hoursList.map((h) => (
                  <option key={h} value={h}>{formatHour(h)} (siang s/d {formatHour(h)})</option>
                ))}
              </select>
            </div>
            <div>
              <span className="lbl">Jam Buka</span>
              <select value={form.openHour} onChange={setField("openHour")} style={{ width: "100%", padding: 10 }}>
                {hoursList.slice(0, 23).map((h) => (
                  <option key={h} value={h}>{formatHour(h)}</option>
                ))}
              </select>
            </div>
            <div>
              <span className="lbl">Jam Tutup</span>
              <select value={form.closeHour} onChange={setField("closeHour")} style={{ width: "100%", padding: 10 }}>
                {hoursList.slice(1).concat([24]).map((h) => (
                  <option key={h} value={h}>{formatHour(h)}</option>
                ))}
              </select>
            </div>
          </div>

          <h3 style={{ marginTop: 14 }}>Tarif Per Jam</h3>
          <div className="two">
            <div>
              <span className="lbl">Weekday Siang (tanpa lampu)</span>
              <input type="number" value={form.weekdayDayPrice} onChange={setField("weekdayDayPrice")} placeholder="110000" />
            </div>
            <div>
              <span className="lbl">Weekday Malam (pakai lampu)</span>
              <input type="number" value={form.weekdayNightPrice} onChange={setField("weekdayNightPrice")} placeholder="150000" />
            </div>
            <div>
              <span className="lbl">Weekend Siang (tanpa lampu)</span>
              <input type="number" value={form.weekendDayPrice} onChange={setField("weekendDayPrice")} placeholder="135000" />
            </div>
            <div>
              <span className="lbl">Weekend Malam (pakai lampu)</span>
              <input type="number" value={form.weekendNightPrice} onChange={setField("weekendNightPrice")} placeholder="180000" />
            </div>
          </div>

          <span className="lbl">Keterangan Singkat</span>
          <input value={form.spec} onChange={setField("spec")} placeholder="Contoh: Vinyl Interlock • Indoor" />

          <span className="lbl">Gambar Lapangan (akan tampil di halaman jadwal)</span>
          <div style={{ display: "flex", gap: 12, alignItems: "center", flexWrap: "wrap" }}>
            <input
              type="file"
              accept="image/*"
              style={{ maxWidth: 320 }}
              onChange={(e) => {
                const file = e.target.files[0];
                if (!file) return;
                if (file.size > 2 * 1024 * 1024) return alert("Ukuran foto maksimal 2 MB.");
                const reader = new FileReader();
                reader.onload = () => setForm({ ...form, img: reader.result });
                reader.readAsDataURL(file);
              }}
            />
            {form.img && (
              <img src={form.img} alt="Preview" style={{ height: 64, borderRadius: 8, objectFit: "cover" }} />
            )}
          </div>

          <div style={{ display: "flex", gap: 8, justifyContent: "flex-end", marginTop: 16 }}>
            <button className="btn o" style={{ width: "auto" }} onClick={() => setForm(null)}>Batal</button>
            <button className="btn" style={{ width: "auto" }} onClick={saveCourt}>Simpan Lapangan</button>
          </div>
        </div>
      )}

      <div className="panel" style={{ marginTop: 16 }}>
        <h2>Jenis Lapangan</h2>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center", marginTop: 10 }}>
          {types.map((t) =>
            editingType?.id === t.id ? (
              <span key={t.id} style={{ display: "inline-flex", gap: 4, alignItems: "center" }}>
                <input
                  style={{ width: 140, padding: 6 }}
                  value={editingType.nama}
                  onChange={(e) => setEditingType({ ...editingType, nama: e.target.value })}
                />
                <button className="btn" style={{ width: "auto", padding: "6px 10px" }} onClick={saveEditType}>✓</button>
                <button className="btn o" style={{ width: "auto", padding: "6px 10px" }} onClick={() => setEditingType(null)}>✕</button>
              </span>
            ) : (
              <span key={t.id} className="bx" style={{ padding: "6px 10px", fontSize: 13 }}>
                {t.nama}{" "}
                <button
                  title="Edit"
                  style={{ border: 0, background: "none", cursor: "pointer", color: "var(--pri)", marginLeft: 4 }}
                  onClick={() => setEditingType(t)}
                >
                  ✎
                </button>
                <button
                  title="Hapus"
                  style={{ border: 0, background: "none", cursor: "pointer", color: "#e11d48" }}
                  onClick={() => removeType(t)}
                >
                  ✕
                </button>
              </span>
            )
          )}
          <input
            style={{ maxWidth: 200 }}
            placeholder="Tambah jenis baru..."
            value={newTypeName}
            onChange={(e) => setNewTypeName(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && addType()}
          />
          <button className="btn" style={{ width: "auto", padding: "8px 14px" }} onClick={addType}>
            + Tambah
          </button>
        </div>
      </div>

      <div style={{ display: "flex", gap: 6, margin: "16px 0", flexWrap: "wrap" }}>
        <button
          className={"tab" + (filterSport === "semua" ? " on" : "")}
          style={{ flex: "none", padding: "8px 16px" }}
          onClick={() => setFilterSport("semua")}
        >
          Semua ({courts.length})
        </button>
        {types.map((t) => (
          <button
            key={t.id}
            className={"tab" + (filterSport === t.id ? " on" : "")}
            style={{ flex: "none", padding: "8px 16px" }}
            onClick={() => setFilterSport(t.id)}
          >
            {t.nama}
          </button>
        ))}
      </div>

      <div className="stats" style={{ gridTemplateColumns: "repeat(auto-fill,minmax(320px,1fr))" }}>
        {list.map((c) => (
          <div className="panel" key={c.id} style={{ borderTop: 0 }}>
            <div
              style={{
                height: 150,
                borderRadius: 10,
                background: c.img ? `url("${c.img}") center/cover` : "var(--soft)",
                marginBottom: 12,
              }}
            />
            <div className="row" style={{ alignItems: "center" }}>
              <h2>{c.name}</h2>
              <div style={{ display: "flex", gap: 6 }}>
                <span className="bx">{typeMap[c.sport] || c.sport}</span>
                <span className="bx">{c.status}</span>
              </div>
            </div>
            <p style={{ color: "#64748b", fontSize: 13, margin: "6px 0 8px" }}>{c.spec || "-"}</p>
            <div className="mono" style={{ fontSize: 12, marginBottom: 8 }}>
              Jam: <b>{formatHour(c.openHour)} - {formatHour(c.closeHour)}</b> · Lampu: <b>{formatHour(c.lampStartHour)}</b>
            </div>
            <div className="row"><span>Weekday Siang</span><b>{rp(c.weekdayDayPrice)}/jam</b></div>
            <div className="row"><span>Weekday Malam</span><b>{rp(c.weekdayNightPrice)}/jam</b></div>
            <div className="row"><span>Weekend Siang</span><b>{rp(c.weekendDayPrice)}/jam</b></div>
            <div className="row"><span>Weekend Malam</span><b>{rp(c.weekendNightPrice)}/jam</b></div>
            <div className="two" style={{ marginTop: 12 }}>
              <button className="btn o" onClick={() => setForm(c)}>Edit</button>
              <button
                className="btn o"
                style={{ color: "#e11d48", borderColor: "#fda4af" }}
                onClick={async () => {
                  if (!confirm("Hapus " + c.name + "?")) return;
                  try {
                    await courtsApi.remove(c.id);
                    await loadAll();
                    onDataChanged?.();
                  } catch (error) {
                    alert(error.message);
                  }
                }}
              >
                Hapus
              </button>
            </div>
          </div>
        ))}
      </div>
    </>
  );
}

const ROLES = ["penyewa", "petugas", "admin"];

function Pengguna() {
  const [users, setUsers] = useState([]);
  const [q, setQ] = useState("");
  const [roleFilter, setRoleFilter] = useState("");
  const [form, setForm] = useState(null);

  const loadUsers = useCallback(async () => {
    try {
      setUsers(await usersApi.all());
    } catch (error) {
      alert(error.message);
    }
  }, []);

  useEffect(() => {
    loadUsers();
  }, [loadUsers]);

  const rows = users.filter(
    (u) =>
      `${u.username} ${u.nama} ${u.email} ${u.wa} ${u.role}`.toLowerCase().includes(q.toLowerCase()) &&
      (!roleFilter || u.role === roleFilter)
  );

  const updateUser = async (id, patch) => {
    try {
      const updated = await usersApi.update(id, patch);
      setUsers(users.map((u) => (u.id === id ? updated : u)));
    } catch (error) {
      alert(error.message);
    }
  };

  const saveForm = async () => {
    if (!form.username?.trim() || !form.nama?.trim()) {
      return alert("Username dan nama wajib diisi.");
    }
    try {
      if (form.id) {
        await usersApi.update(form.id, {
          username: form.username.trim(),
          nama: form.nama.trim(),
          wa: form.wa.trim(),
          email: form.email.trim(),
          role: form.role,
          aktif: form.aktif,
          ...(form.password ? { password: form.password } : {}),
        });
      } else {
        await usersApi.create({
          username: form.username.trim(),
          nama: form.nama.trim(),
          wa: form.wa.trim(),
          email: form.email.trim(),
          role: form.role,
          aktif: form.aktif,
          password: form.password || "123456",
        });
      }
      setForm(null);
      loadUsers();
    } catch (error) {
      alert(error.message);
    }
  };

  return (
    <>
      <div className="row" style={{ flexWrap: "wrap", gap: 12 }}>
        <div>
          <h1 style={{ fontSize: 32 }}>Kelola Data User</h1>
          <p style={{ color: "#64748b" }}>Kelola akun penyewa, petugas, dan admin beserta status aktifnya.</p>
        </div>
        <button
          className="btn"
          style={{ width: "auto" }}
          onClick={() =>
            setForm({ username: "", nama: "", wa: "", email: "", role: "penyewa", aktif: true, password: "" })
          }
        >
          + Tambah User
        </button>
      </div>

      {form && (
        <div className="panel" style={{ margin: "16px 0", border: "2px solid var(--pri)" }}>
          <h2>{form.id ? "Edit User" : "Tambah User Baru"}</h2>
          <div className="two">
            <div>
              <span className="lbl">Username *</span>
              <input value={form.username} onChange={(e) => setForm({ ...form, username: e.target.value })} />
            </div>
            <div>
              <span className="lbl">Nama Lengkap *</span>
              <input value={form.nama} onChange={(e) => setForm({ ...form, nama: e.target.value })} />
            </div>
            <div>
              <span className="lbl">No. WhatsApp</span>
              <input value={form.wa} onChange={(e) => setForm({ ...form, wa: e.target.value })} />
            </div>
            <div>
              <span className="lbl">Email</span>
              <input value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
            </div>
            <div>
              <span className="lbl">Peran</span>
              <select
                value={form.role}
                onChange={(e) => setForm({ ...form, role: e.target.value })}
                style={{ width: "100%", padding: 10 }}
              >
                {ROLES.map((r) => (
                  <option key={r} value={r}>{r}</option>
                ))}
              </select>
            </div>
            <div>
              <span className="lbl">{form.id ? "Password Baru (kosongkan jika tetap)" : "Password (default: 123456)"}</span>
              <input
                type="password"
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
              />
            </div>
          </div>
          <div style={{ display: "flex", gap: 8, justifyContent: "flex-end", marginTop: 14 }}>
            <button className="btn o" style={{ width: "auto" }} onClick={() => setForm(null)}>Batal</button>
            <button className="btn" style={{ width: "auto" }} onClick={saveForm}>Simpan User</button>
          </div>
        </div>
      )}

      <div className="panel" style={{ display: "flex", gap: 12, flexWrap: "wrap", margin: "16px 0" }}>
        <input
          style={{ flex: 1, minWidth: 220 }}
          placeholder="Cari username, nama, atau email..."
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
        <select value={roleFilter} onChange={(e) => setRoleFilter(e.target.value)} style={{ padding: 10 }}>
          <option value="">Semua peran</option>
          {ROLES.map((r) => (
            <option key={r} value={r}>{r}</option>
          ))}
        </select>
      </div>

      <div style={{ overflowX: "auto" }}>
        <table className="tbl">
          <thead>
            <tr>
              {["Username", "Nama", "Kontak", "Peran", "Status", "Aksi"].map((h) => (
                <th key={h}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((u) => (
              <tr key={u.id}>
                <td className="mono">@{u.username}</td>
                <td><b>{u.nama}</b></td>
                <td>{u.wa || u.email || "-"}</td>
                <td>
                  <select
                    value={u.role}
                    onChange={(e) => updateUser(u.id, { role: e.target.value })}
                    style={{ padding: 6 }}
                  >
                    {ROLES.map((r) => (
                      <option key={r} value={r}>{r}</option>
                    ))}
                  </select>
                </td>
                <td>{u.aktif ? "🟢 Aktif" : "⚪ Nonaktif"}</td>
                <td style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                  <button
                    className="btn o"
                    style={{ width: "auto", padding: "6px 10px" }}
                    onClick={() => setForm({ ...u, password: "" })}
                  >
                    Edit
                  </button>
                  <button
                    className="btn o"
                    style={{ width: "auto", padding: "6px 10px" }}
                    onClick={() => updateUser(u.id, { aktif: !u.aktif })}
                  >
                    {u.aktif ? "Nonaktifkan" : "Aktifkan"}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}

function Laporan({ user }) {
  const [startDate, setStartDate] = useState(monthStartIso);
  const [endDate, setEndDate] = useState(todayIso);
  const [report, setReport] = useState({
    totalRevenue: 0,
    totalTransactions: 0,
    totalHours: 0,
    cancelledCount: 0,
    cancelledValue: 0,
    perCourt: [],
  });

  const [auditData, setAuditData] = useState({ items: [], total: 0, page: 1, totalPages: 1 });
  const [auditPage, setAuditPage] = useState(1);
  const [auditType, setAuditType] = useState("semua");
  const [auditQ, setAuditQ] = useState("");
  const auditLimit = 15;

  const loadReport = useCallback(async () => {
    try {
      const res = await reportsApi.revenue({ startDate, endDate });
      setReport(res);
    } catch (error) {
      alert(error.message);
    }
  }, [startDate, endDate]);

  const loadAudit = useCallback(async () => {
    try {
      const res = await reportsApi.audit({
        page: auditPage,
        limit: auditLimit,
        actionType: auditType,
        q: auditQ,
      });
      setAuditData(res);
    } catch (error) {
      alert(error.message);
    }
  }, [auditPage, auditType, auditQ]);

  useEffect(() => {
    loadReport();
  }, [loadReport]);

  useEffect(() => {
    loadAudit();
  }, [loadAudit]);

  const exportExcel = async () => {
    const html = `
      <html xmlns:x="urn:schemas-microsoft-com:office:excel">
        <head><meta charset="utf-8" /></head>
        <body>
          <h3>Rekap Pendapatan Per Lapangan (${startDate} s/d ${endDate})</h3>
          <table border="1">
            <thead>
              <tr>
                <th>Lapangan</th>
                <th>Jenis</th>
                <th>Transaksi Lunas/Selesai</th>
                <th>Total Jam</th>
                <th>Total Pendapatan (Rp)</th>
              </tr>
            </thead>
            <tbody>
              ${report.perCourt
                .map(
                  (r) =>
                    `<tr><td>${r.courtName}</td><td>${r.sport}</td><td>${r.txCount}</td><td>${r.totalHours}</td><td>${r.totalRevenue}</td></tr>`
                )
                .join("")}
              <tr>
                <td colspan="2"><b>TOTAL</b></td>
                <td><b>${report.totalTransactions}</b></td>
                <td><b>${report.totalHours}</b></td>
                <td><b>${report.totalRevenue}</b></td>
              </tr>
            </tbody>
          </table>
        </body>
      </html>
    `;
    const blob = new Blob([html], { type: "application/vnd.ms-excel;charset=utf-8;" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `rekap-pendapatan-${startDate}-sd-${endDate}.xls`;
    a.click();

    await reportsApi.logExport({
      actor: `${user.nama} (@${user.username})`,
      actorRole: "admin",
      action: `Ekspor rekap pendapatan Excel (${startDate} s/d ${endDate})`,
    });
    loadAudit();
  };

  const exportPdf = async () => {
    await reportsApi.logExport({
      actor: `${user.nama} (@${user.username})`,
      actorRole: "admin",
      action: `Ekspor/cetak rekap pendapatan PDF (${startDate} s/d ${endDate})`,
    });
    await loadAudit();
    window.print();
  };

  return (
    <>
      <div className="row noprint" style={{ flexWrap: "wrap", gap: 12 }}>
        <div>
          <h1 style={{ fontSize: 32 }}>Rekap Pendapatan &amp; Audit Log</h1>
          <p style={{ color: "#64748b" }}>
            Rekap pendapatan per lapangan berdasarkan rentang tanggal, ekspor Excel/PDF, dan riwayat audit log.
          </p>
        </div>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          <button className="btn o" style={{ width: "auto" }} onClick={exportExcel}>
            📊 Ekspor Excel (.xls)
          </button>
          <button className="btn" style={{ width: "auto" }} onClick={exportPdf}>
            🖨 Ekspor PDF / Cetak
          </button>
        </div>
      </div>

      <div className="panel print-area" style={{ marginTop: 16, marginBottom: 20 }}>
        <div className="row" style={{ flexWrap: "wrap", gap: 12, alignItems: "flex-end", marginBottom: 14 }}>
          <div>
            <h2>Rekap Pendapatan Per Lapangan</h2>
            <div className="mono" style={{ fontSize: 12, color: "#64748b" }}>
              Periode: {startDate} s/d {endDate} (status lunas &amp; selesai)
            </div>
          </div>
          <div className="noprint" style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
            <div>
              <span className="lbl" style={{ marginTop: 0 }}>Dari Tanggal</span>
              <input type="date" value={startDate} onChange={(e) => e.target.value && setStartDate(e.target.value)} />
            </div>
            <div>
              <span className="lbl" style={{ marginTop: 0 }}>Sampai Tanggal</span>
              <input type="date" value={endDate} onChange={(e) => e.target.value && setEndDate(e.target.value)} />
            </div>
          </div>
        </div>

        <div className="stats">
          <div className="panel" style={{ boxShadow: "none" }}>
            <span className="lbl">Total Pendapatan</span>
            <h2 style={{ fontSize: 26 }}>{rp(report.totalRevenue)}</h2>
          </div>
          <div className="panel" style={{ boxShadow: "none" }}>
            <span className="lbl">Transaksi Lunas / Selesai</span>
            <h2 style={{ fontSize: 26 }}>{report.totalTransactions} transaksi</h2>
            <span style={{ color: "#64748b" }}>{report.totalHours} jam terpakai</span>
          </div>
          <div className="panel" style={{ boxShadow: "none" }}>
            <span className="lbl">Dibatalkan</span>
            <h2 style={{ fontSize: 26 }}>{report.cancelledCount} booking</h2>
            <span style={{ color: "#64748b" }}>Senilai {rp(report.cancelledValue)}</span>
          </div>
        </div>

        <div style={{ overflowX: "auto" }}>
          <table className="tbl">
            <thead>
              <tr>
                <th>Lapangan</th>
                <th>Jenis</th>
                <th>Jumlah Transaksi</th>
                <th>Total Jam</th>
                <th>Total Pendapatan</th>
              </tr>
            </thead>
            <tbody>
              {report.perCourt.map((r) => (
                <tr key={r.courtId}>
                  <td><b>{r.courtName}</b></td>
                  <td>{r.sport}</td>
                  <td>{r.txCount}</td>
                  <td>{r.totalHours} jam</td>
                  <td><b>{rp(r.totalRevenue)}</b></td>
                </tr>
              ))}
              {report.perCourt.length === 0 && (
                <tr>
                  <td colSpan={5} style={{ color: "#64748b" }}>Belum ada data lapangan.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      <div className="panel noprint">
        <div className="row" style={{ flexWrap: "wrap", gap: 10, alignItems: "center", marginBottom: 12 }}>
          <div>
            <h2>Audit Log Sistem</h2>
            <span className="mono" style={{ fontSize: 12, color: "#64748b" }}>
              Mencatat aktivitas login, booking, bayar, batal, dan ekspor (LIMIT {auditLimit}/halaman)
            </span>
          </div>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            <select
              value={auditType}
              onChange={(e) => {
                setAuditType(e.target.value);
                setAuditPage(1);
              }}
              style={{ padding: 8 }}
            >
              <option value="semua">Semua Aksi</option>
              <option value="login">Login</option>
              <option value="booking">Booking</option>
              <option value="bayar">Bayar</option>
              <option value="batal">Batal</option>
              <option value="ekspor">Ekspor</option>
            </select>
            <input
              style={{ maxWidth: 220 }}
              placeholder="Cari pelaku / aktivitas..."
              value={auditQ}
              onChange={(e) => {
                setAuditQ(e.target.value);
                setAuditPage(1);
              }}
            />
          </div>
        </div>

        <div style={{ overflowX: "auto" }}>
          <table className="tbl">
            <thead>
              <tr>
                <th>Waktu</th>
                <th>Pelaku</th>
                <th>Aksi</th>
                <th>Keterangan</th>
              </tr>
            </thead>
            <tbody>
              {auditData.items.map((l) => (
                <tr key={l.id}>
                  <td className="mono" style={{ whiteSpace: "nowrap" }}>
                    {l.createdAt ? new Date(l.createdAt).toLocaleString("id-ID") : "-"}
                  </td>
                  <td><b>{l.actor}</b></td>
                  <td><span className="bx">{l.actionType}</span></td>
                  <td>{l.action}</td>
                </tr>
              ))}
              {auditData.items.length === 0 && (
                <tr>
                  <td colSpan={4} style={{ color: "#64748b" }}>Belum ada aktivitas audit.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="row" style={{ alignItems: "center", marginTop: 12 }}>
          <button
            className="btn o"
            style={{ width: "auto", padding: "8px 14px" }}
            disabled={auditPage <= 1}
            onClick={() => setAuditPage((p) => p - 1)}
          >
            ← Sebelumnya
          </button>
          <span className="mono" style={{ fontSize: 12 }}>
            Halaman {auditData.page} dari {auditData.totalPages} ({auditData.total} log)
          </span>
          <button
            className="btn o"
            style={{ width: "auto", padding: "8px 14px" }}
            disabled={auditPage >= auditData.totalPages}
            onClick={() => setAuditPage((p) => p + 1)}
          >
            Berikutnya →
          </button>
        </div>
      </div>
    </>
  );
}

export default function Admin({ user, onDataChanged, onGo, onLogout }) {
  const [tab, setTab] = useState("lap");
  const NAV = [
    ["lap", "▤ Jenis, Lapangan & Tarif"],
    ["user", "☰ Data User"],
    ["rekap", "▧ Rekap & Audit Log"],
  ];

  return (
    <div className="op">
      <aside className="side noprint">
        <h2 style={{ padding: 20 }}>ADMIN</h2>
        <nav style={{ flex: 1 }}>
          {NAV.map(([k, n]) => (
            <button key={k} className={tab === k ? "on" : ""} onClick={() => setTab(k)}>
              <b>{n}</b>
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
                background: "#166534",
                color: "#fff",
                borderRadius: 6,
                padding: "3px 10px",
                fontSize: 12,
                fontWeight: 700,
                letterSpacing: 1,
              }}
            >
              ADMIN
            </span>
          </div>
          <div style={{ marginLeft: "auto", display: "flex", alignItems: "center", gap: 10 }}>
            <span style={{ color: "#64748b", fontSize: 14 }}>
              {user.nama} (@{user.username})
            </span>
            <button
              className="btn o"
              style={{ width: "auto", padding: 8, color: "#e11d48", borderColor: "#fda4af" }}
              onClick={onLogout}
            >
              Keluar
            </button>
          </div>
        </header>

        <div className="pad">
          {tab === "lap" && <Lapangan onDataChanged={onDataChanged} />}
          {tab === "user" && <Pengguna />}
          {tab === "rekap" && <Laporan user={user} />}
        </div>
      </div>
    </div>
  );
}
