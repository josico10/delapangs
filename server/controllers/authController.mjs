import { UserModel } from "../models/userModel.mjs";
import { AuditLogModel } from "../models/auditLogModel.mjs";
import {
  HttpError,
  generateId,
  hashPassword,
  nullIfBlank,
  parseBody,
} from "../utils/http.mjs";
import { formatUser, renderJson } from "../views/jsonView.mjs";

export const AuthController = {
  async register(req, res) {
    const f = await parseBody(req);
    const username = String(f.username || "").trim().toLowerCase();
    if (!username || username.length < 3 || !f.nama?.trim() || !f.password || f.password.length < 6) {
      throw new HttpError(400, "Username (min 3), nama lengkap, dan kata sandi (min 6) wajib diisi");
    }
    if (!/^[a-z0-9._-]+$/.test(username)) {
      throw new HttpError(400, "Username hanya boleh berisi huruf, angka, titik, garis bawah, atau tanda hubung");
    }
    if (await UserModel.findByUsername(username)) {
      throw new HttpError(409, "Username sudah terdaftar");
    }
    const email = nullIfBlank(f.email);
    if (email && (await UserModel.findByEmail(email))) {
      throw new HttpError(409, "Email sudah terdaftar");
    }

    const user = await UserModel.create({
      id: generateId("USR-"),
      username,
      nama: f.nama.trim(),
      email,
      wa: f.wa || "",
      passwordHash: hashPassword(f.password),
      role: "penyewa",
      aktif: 1,
    });
    renderJson(res, 201, formatUser(user));
  },

  async login(req, res) {
    const f = await parseBody(req);
    const rawKey = String(f.username || f.email || f.identifier || "").trim();
    if (!rawKey || !f.password) {
      throw new HttpError(400, "Username dan kata sandi wajib diisi");
    }
    const user = await UserModel.findActiveByLoginKey(rawKey);
    if (!user || user.password_hash !== hashPassword(f.password || "")) {
      throw new HttpError(401, "Username atau kata sandi salah");
    }
    await AuditLogModel.create({
      actor: `${user.nama} (@${user.username})`,
      actorRole: user.role,
      actionType: "login",
      action: `Login ke sistem sebagai ${user.role}`,
    });
    renderJson(res, 200, formatUser(user));
  },
};
