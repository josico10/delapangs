import { UserModel } from "../models/userModel.mjs";
import {
  HttpError,
  generateId,
  hashPassword,
  nullIfBlank,
  parseBody,
} from "../utils/http.mjs";
import { formatUser, renderJson } from "../views/jsonView.mjs";

export const UserController = {
  async index(_req, res, url) {
    const roleFilter = url.searchParams.get("role");
    const rows = await UserModel.findAll(roleFilter);
    renderJson(res, 200, rows.map(formatUser));
  },

  async store(req, res) {
    const f = await parseBody(req);
    const username = String(f.username || "").trim().toLowerCase();
    if (!username || !f.nama?.trim()) {
      throw new HttpError(400, "Username dan nama wajib diisi");
    }
    if (await UserModel.findByUsername(username)) {
      throw new HttpError(409, "Username sudah terdaftar");
    }
    const email = nullIfBlank(f.email);
    if (email && (await UserModel.findByEmail(email))) {
      throw new HttpError(409, "Email sudah terdaftar");
    }

    const created = await UserModel.create({
      id: generateId("USR-"),
      username,
      nama: f.nama.trim(),
      email,
      wa: f.wa || "",
      passwordHash: hashPassword(f.password || "123456"),
      role: f.role || "penyewa",
      aktif: f.aktif !== false ? 1 : 0,
    });
    renderJson(res, 201, formatUser(created));
  },

  async update(req, res, id) {
    const cur = await UserModel.findById(id);
    if (!cur) throw new HttpError(404, "Pengguna tidak ditemukan");
    const f = await parseBody(req);

    const updated = await UserModel.update(id, {
      username: f.username !== undefined ? String(f.username).trim().toLowerCase() : cur.username,
      nama: f.nama ?? cur.nama,
      email: f.email !== undefined ? nullIfBlank(f.email) : cur.email,
      wa: f.wa ?? cur.wa ?? "",
      passwordHash: f.password ? hashPassword(f.password) : cur.password_hash,
      role: f.role ?? cur.role,
      aktif: f.aktif !== undefined ? (f.aktif ? 1 : 0) : cur.aktif,
    });
    renderJson(res, 200, formatUser(updated));
  },

  async destroy(_req, res, id) {
    await UserModel.remove(id);
    renderJson(res, 204, null);
  },
};
