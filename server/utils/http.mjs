import crypto from "node:crypto";

export const generateId = (prefix) =>
  prefix + crypto.randomBytes(5).toString("hex").toUpperCase();

export const hashPassword = (value) =>
  crypto.createHash("sha256").update(value).digest("hex");

export const nullIfBlank = (v) =>
  typeof v === "string" && v.trim() ? v.trim() : null;

export const slugify = (v) =>
  String(v || "")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

export function parseJsonArray(val) {
  if (Array.isArray(val)) return val;
  if (!val) return [];
  try {
    const parsed = JSON.parse(val);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function parseBody(req) {
  return new Promise((resolve, reject) => {
    let raw = "";
    req.on("data", (chunk) => (raw += chunk));
    req.on("end", () => {
      try {
        resolve(raw ? JSON.parse(raw) : {});
      } catch {
        reject(new HttpError(400, "JSON tidak valid"));
      }
    });
  });
}

export function parsePagination(searchParams, defaultLimit = 10) {
  const limit = Math.min(50, Math.max(1, Number(searchParams.get("limit") || defaultLimit)));
  const page = Math.max(1, Number(searchParams.get("page") || 1));
  const offset = (page - 1) * limit;
  return { limit, page, offset };
}

export class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}
