const base = "/api";

export async function api(path, options = {}) {
  const res = await fetch(base + path, {
    ...options,
    headers: { "Content-Type": "application/json", ...(options.headers || {}) },
  });
  if (res.status === 204) return null;
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || "Permintaan gagal");
  return data;
}

const qs = (params = {}) => {
  const sp = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v !== undefined && v !== null && v !== "") sp.set(k, String(v));
  });
  const str = sp.toString();
  return str ? `?${str}` : "";
};

export const auth = {
  register: (data) => api("/auth/register", { method: "POST", body: JSON.stringify(data) }),
  login: (data) => api("/auth/login", { method: "POST", body: JSON.stringify(data) }),
};

export const sportTypesApi = {
  all: () => api("/sport-types"),
  create: (data) => api("/sport-types", { method: "POST", body: JSON.stringify(data) }),
  update: (id, data) => api(`/sport-types/${id}`, { method: "PATCH", body: JSON.stringify(data) }),
  remove: (id) => api(`/sport-types/${id}`, { method: "DELETE" }),
};

export const courtsApi = {
  all: (params) => api("/courts" + qs(params)),
  create: (data) => api("/courts", { method: "POST", body: JSON.stringify(data) }),
  update: (id, data) => api(`/courts/${id}`, { method: "PATCH", body: JSON.stringify(data) }),
  remove: (id) => api(`/courts/${id}`, { method: "DELETE" }),
};

export const bookingsApi = {
  list: (params) => api("/bookings" + qs(params)),
  slots: (params) => api("/bookings/slots" + qs(params)),
  create: (data) => api("/bookings", { method: "POST", body: JSON.stringify(data) }),
  update: (id, data) => api(`/bookings/${id}`, { method: "PATCH", body: JSON.stringify(data) }),
};

export const usersApi = {
  all: (params) => api("/users" + qs(params)),
  create: (data) => api("/users", { method: "POST", body: JSON.stringify(data) }),
  update: (id, data) => api(`/users/${id}`, { method: "PATCH", body: JSON.stringify(data) }),
  remove: (id) => api(`/users/${id}`, { method: "DELETE" }),
};

export const reportsApi = {
  revenue: (params) => api("/reports/revenue" + qs(params)),
  logExport: (data) => api("/audit/export", { method: "POST", body: JSON.stringify(data) }),
  audit: (params) => api("/audit" + qs(params)),
};
