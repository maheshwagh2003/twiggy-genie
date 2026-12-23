import { API_V1 } from '@/config/api'

const KEY = 'twiggy.tokens'
export const tokens = {
  get() { try { return JSON.parse(localStorage.getItem(KEY)) } catch { return null } },
  set(t) { localStorage.setItem(KEY, JSON.stringify({ access_token: t.access_token, refresh_token: t.refresh_token })) },
  clear() { localStorage.removeItem(KEY) },
}

export class ApiError extends Error {
  constructor(status, code, message, details) {
    super(message); this.status = status; this.code = code; this.details = details
  }
}

let onLogout = () => {}
export const setLogoutHandler = (fn) => { onLogout = fn }

async function rawFetch(url, options) {
  try {
    return await fetch(url, options)
  } catch (e) {
    if (e.name === 'AbortError') throw e
    throw new ApiError(0, 'network_error', 'Cannot reach the server. Is the backend running?')
  }
}

export async function parseError(res) {
  let body = null
  try { body = await res.json() } catch { /* not JSON */ }
  const e = body?.error
  let message = e?.message || res.statusText || 'Request failed'
  if (e?.code === 'validation_error' && Array.isArray(e.details)) message = e.details.map((d) => d.msg).join('; ')
  return new ApiError(res.status, e?.code || 'http_error', message, e?.details)
}

let refreshing = null
function refreshTokens() {
  const t = tokens.get()
  if (!t?.refresh_token) return Promise.resolve(false)
  if (!refreshing) {
    refreshing = rawFetch(`${API_V1}/auth/refresh`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refresh_token: t.refresh_token }),
    })
      .then(async (r) => { if (!r.ok) return false; tokens.set(await r.json()); return true })
      .catch(() => false)
      .finally(() => { refreshing = null })
  }
  return refreshing
}

export async function authFetch(path, options = {}, retry = true) {
  const t = tokens.get()
  const headers = { ...(options.headers || {}) }
  if (options.body && !headers['Content-Type']) headers['Content-Type'] = 'application/json'
  if (t?.access_token) headers.Authorization = `Bearer ${t.access_token}`
  const res = await rawFetch(`${API_V1}${path}`, { ...options, headers })
  if (res.status === 401 && retry && t?.refresh_token) {
    if (await refreshTokens()) return authFetch(path, options, false)
    tokens.clear(); onLogout()
  }
  return res
}

async function request(path, { method = 'GET', body } = {}) {
  const res = await authFetch(path, { method, body: body !== undefined ? JSON.stringify(body) : undefined })
  if (!res.ok) throw await parseError(res)
  return res.status === 204 ? null : res.json()
}

async function publicPost(path, body) {
  const res = await rawFetch(`${API_V1}${path}`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
  })
  if (!res.ok) throw await parseError(res)
  return res.status === 204 ? null : res.json()
}

export const api = {
  signup: (b) => publicPost('/auth/signup', b),
  login: (b) => publicPost('/auth/login', b),
  logout: (refresh_token) => publicPost('/auth/logout', { refresh_token }),
  profile: () => request('/profile'),
  saveProfile: (b) => request('/profile', { method: 'PUT', body: b }),
  cart: () => request('/cart'),
  addToCart: (dish_id, quantity = 1) => request('/cart/items', { method: 'POST', body: { dish_id, quantity } }),
  setQty: (id, quantity) => request(`/cart/items/${id}`, { method: 'PATCH', body: { quantity } }),
  removeItem: (id) => request(`/cart/items/${id}`, { method: 'DELETE' }),
  clearCart: () => request('/cart', { method: 'DELETE' }),
  orders: () => request('/orders'),
  track: (id) => request(`/orders/${id}/track`),
  cancel: (id) => request(`/orders/${id}/cancel`, { method: 'POST' }),
  sessions: () => request('/chat/sessions'),
  createSession: () => request('/chat/sessions', { method: 'POST' }),
  messages: (id) => request(`/chat/sessions/${id}/messages`),
}