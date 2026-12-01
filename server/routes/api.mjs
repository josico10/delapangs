import { HealthController } from "../controllers/healthController.mjs";
import { AuthController } from "../controllers/authController.mjs";
import { SportTypeController } from "../controllers/sportTypeController.mjs";
import { CourtController } from "../controllers/courtController.mjs";
import { BookingController } from "../controllers/bookingController.mjs";
import { UserController } from "../controllers/userController.mjs";
import { ReportController } from "../controllers/reportController.mjs";
import { HttpError } from "../utils/http.mjs";
import { renderError, renderJson } from "../views/jsonView.mjs";

const ROUTES = [
  ["GET", ["api", "health"], (req, res, url) => HealthController.check(req, res, url)],
  ["POST", ["api", "auth", "register"], (req, res) => AuthController.register(req, res)],
  ["POST", ["api", "auth", "login"], (req, res) => AuthController.login(req, res)],

  ["GET", ["api", "sport-types"], (req, res) => SportTypeController.index(req, res)],
  ["POST", ["api", "sport-types"], (req, res) => SportTypeController.store(req, res)],
  ["PUT", ["api", "sport-types", ":id"], (req, res, _u, id) => SportTypeController.update(req, res, id)],
  ["PATCH", ["api", "sport-types", ":id"], (req, res, _u, id) => SportTypeController.update(req, res, id)],
  ["DELETE", ["api", "sport-types", ":id"], (req, res, _u, id) => SportTypeController.destroy(req, res, id)],

  ["GET", ["api", "courts"], (req, res, url) => CourtController.index(req, res, url)],
  ["POST", ["api", "courts"], (req, res) => CourtController.store(req, res)],
  ["PUT", ["api", "courts", ":id"], (req, res, _u, id) => CourtController.update(req, res, id)],
  ["PATCH", ["api", "courts", ":id"], (req, res, _u, id) => CourtController.update(req, res, id)],
  ["DELETE", ["api", "courts", ":id"], (req, res, _u, id) => CourtController.destroy(req, res, id)],

  ["GET", ["api", "bookings", "slots"], (req, res, url) => BookingController.slots(req, res, url)],
  ["GET", ["api", "bookings"], (req, res, url) => BookingController.index(req, res, url)],
  ["POST", ["api", "bookings"], (req, res) => BookingController.store(req, res)],
  ["PUT", ["api", "bookings", ":id"], (req, res, _u, id) => BookingController.update(req, res, id)],
  ["PATCH", ["api", "bookings", ":id"], (req, res, _u, id) => BookingController.update(req, res, id)],
  ["DELETE", ["api", "bookings", ":id"], (req, res, _u, id) => BookingController.destroy(req, res, id)],

  ["GET", ["api", "users"], (req, res, url) => UserController.index(req, res, url)],
  ["POST", ["api", "users"], (req, res) => UserController.store(req, res)],
  ["PUT", ["api", "users", ":id"], (req, res, _u, id) => UserController.update(req, res, id)],
  ["PATCH", ["api", "users", ":id"], (req, res, _u, id) => UserController.update(req, res, id)],
  ["DELETE", ["api", "users", ":id"], (req, res, _u, id) => UserController.destroy(req, res, id)],

  ["GET", ["api", "reports", "revenue"], (req, res, url) => ReportController.revenue(req, res, url)],
  ["POST", ["api", "audit", "export"], (req, res) => ReportController.logExport(req, res)],
  ["GET", ["api", "audit"], (req, res, url) => ReportController.auditIndex(req, res, url)],
];

function matchRoute(method, parts) {
  for (const [routeMethod, pattern, handler] of ROUTES) {
    if (routeMethod !== method || pattern.length !== parts.length) continue;
    let idParam = null;
    let matched = true;
    for (let i = 0; i < pattern.length; i += 1) {
      if (pattern[i] === ":id") {
        idParam = parts[i];
      } else if (pattern[i] !== parts[i]) {
        matched = false;
        break;
      }
    }
    if (matched) return { handler, idParam };
  }
  return null;
}

export async function routeRequest(req, res) {
  if (req.method === "OPTIONS") return renderJson(res, 204, null);

  try {
    const url = new URL(req.url, `http://${req.headers.host}`);
    const parts = url.pathname.split("/").filter(Boolean);
    const match = matchRoute(req.method, parts);

    if (!match) {
      return renderError(res, 404, "Endpoint tidak ditemukan");
    }
    await match.handler(req, res, url, match.idParam);
  } catch (error) {
    const status = error instanceof HttpError ? error.status : 400;
    renderError(res, status, error.message || "Terjadi kesalahan");
  }
}
