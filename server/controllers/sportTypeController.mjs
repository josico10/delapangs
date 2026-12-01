import { SportTypeModel } from "../models/sportTypeModel.mjs";
import { HttpError, parseBody, slugify } from "../utils/http.mjs";
import { renderJson } from "../views/jsonView.mjs";

export const SportTypeController = {
  async index(_req, res) {
    const rows = await SportTypeModel.findAll();
    renderJson(res, 200, rows);
  },

  async store(req, res) {
    const f = await parseBody(req);
    const nama = String(f.nama || "").trim();
    if (!nama) throw new HttpError(400, "Nama jenis lapangan wajib diisi");
    const typeId = slugify(f.id || nama);
    if (!typeId) throw new HttpError(400, "ID jenis lapangan tidak valid");
    if (await SportTypeModel.findById(typeId)) {
      throw new HttpError(409, "Jenis lapangan sudah ada");
    }
    const created = await SportTypeModel.create({ id: typeId, nama });
    renderJson(res, 201, created);
  },

  async update(req, res, id) {
    const f = await parseBody(req);
    const nama = String(f.nama || "").trim();
    if (!nama) throw new HttpError(400, "Nama jenis lapangan wajib diisi");
    const updated = await SportTypeModel.update(id, nama);
    if (!updated) throw new HttpError(404, "Jenis lapangan tidak ditemukan");
    renderJson(res, 200, updated);
  },

  async destroy(_req, res, id) {
    if (await SportTypeModel.isUsedByCourt(id)) {
      throw new HttpError(409, "Masih ada lapangan dengan jenis ini");
    }
    await SportTypeModel.remove(id);
    renderJson(res, 204, null);
  },
};
