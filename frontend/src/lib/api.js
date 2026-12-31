const API_BASE = (import.meta.env.VITE_API_URL || "http://localhost:3000/api/v1").replace(/\/$/, "");

let accessToken = null;
let refreshRequest = null;

export const setAccessToken = (token) => {
  accessToken = token || null;
};

export function refreshSession() {
  refreshRequest ||= request("/auth/refreshToken", { method: "POST" }, false)
    .then((result) => {
      setAccessToken(result.data?.token);
      return result;
    })
    .catch((error) => {
      setAccessToken(null);
      throw error;
    })
    .finally(() => { refreshRequest = null; });
  return refreshRequest;
}

async function request(path, options = {}, retry = true) {
  const headers = new Headers(options.headers || {});
  if (options.body && !(options.body instanceof FormData)) headers.set("Content-Type", "application/json");
  if (accessToken) headers.set("Authorization", `Bearer ${accessToken}`);

  const response = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
    credentials: "include",
  });
  const payload = response.status === 204 ? null : await response.json().catch(() => null);

  if (response.status === 401 && retry && !path.startsWith("/auth/")) {
    const refreshed = await refreshSession().catch(() => null);
    if (refreshed?.data?.token) return request(path, options, false);
  }

  if (!response.ok) {
    const error = new Error(payload?.message || "حصلت مشكلة أثناء الاتصال. جرّب تاني.");
    error.status = response.status;
    error.code = payload?.code;
    throw error;
  }
  return payload;
}

export const api = {
  get: (path) => request(path),
  post: (path, body) => request(path, { method: "POST", body: body instanceof FormData ? body : JSON.stringify(body) }),
  patch: (path, body) => request(path, { method: "PATCH", body: body instanceof FormData ? body : JSON.stringify(body) }),
  delete: (path) => request(path, { method: "DELETE" }),
};

export function assetUrl(path) {
  if (!path) return "";
  if (/^https?:\/\//i.test(path)) return path;
  try {
    const origin = new URL(API_BASE).origin;
    return `${origin}${path.startsWith("/") ? path : `/${path}`}`;
  } catch {
    return path;
  }
}

export { API_BASE };
