/**
 * Thin wrapper over fetch. Adds the bearer token, parses the body once, and
 * turns any error response into an Error carrying the backend's own message
 * (plus per-field messages, so forms can show them inline).
 */
const BASE = import.meta.env.VITE_API_URL || '';

export class ApiError extends Error {
  constructor(message, status, details) {
    super(message);
    this.status = status;
    this.details = details || null;
  }
}

export async function api(path, { method = 'GET', body, auth = true, signal } = {}) {
  const headers = {};
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  const token = readToken();
  if (auth && token) headers.Authorization = `Bearer ${token}`;

  let res;
  try {
    res = await fetch(`${BASE}/api${path}`, {
      method,
      headers,
      signal,
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new ApiError('Cannot reach the server. Check that the backend is running.', 0);
  }

  const text = await res.text();
  let data = null;
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = null;
    }
  }

  if (!res.ok) {
    if (res.status === 401 && auth && token) {
      // The token is gone or expired. Drop it and tell the app, so the header,
      // the cart badge and the route guards stop pretending we are signed in.
      clearToken();
      window.dispatchEvent(new CustomEvent(SIGNED_OUT));
    }
    const message =
      data?.message ||
      (res.status === 401 ? 'Please sign in to continue' : null) ||
      (res.status === 403 ? 'You do not have access to that' : null) ||
      `Something went wrong (${res.status})`;
    throw new ApiError(message, res.status, data?.details);
  }
  return data;
}

/** Multipart upload; returns { url }. */
export async function uploadImage(file) {
  const form = new FormData();
  form.append('file', file);
  const token = readToken();
  const res = await fetch(`${BASE}/api/uploads`, {
    method: 'POST',
    headers: token ? { Authorization: `Bearer ${token}` } : {},
    body: form,
  });
  const text = await res.text();
  const data = text ? JSON.parse(text) : null;
  if (!res.ok) throw new ApiError(data?.message || 'Upload failed', res.status);
  return data;
}

/** Fired when the server rejects our token, so AuthContext can clear the session. */
export const SIGNED_OUT = 'shophub:signed-out';

const TOKEN_KEY = 'shophub.token';
export const readToken = () => {
  try {
    return localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
};
export const saveToken = (t) => {
  try {
    localStorage.setItem(TOKEN_KEY, t);
  } catch { /* storage unavailable */ }
};
export const clearToken = () => {
  try {
    localStorage.removeItem(TOKEN_KEY);
  } catch { /* storage unavailable */ }
};

const currency = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });
export const money = (v) => currency.format(Number(v ?? 0));

export const dateTime = (iso) =>
  new Date(iso).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' });

export const dateOnly = (iso) =>
  new Date(iso).toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'long' });

export const shortDate = (iso) =>
  new Date(iso).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });
