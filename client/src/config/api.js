const API_BASE = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '')

export function getApiBase() {
  return API_BASE
}

export function mediaUrl(path) {
  if (!path) return ''
  if (path.startsWith('http') || path.startsWith('data:')) return path
  return `${API_BASE}${path.startsWith('/') ? path : `/${path}`}`
}

/** Use for car listing images: server files live under /uploads; bundled Vite assets must stay as-is. */
export function carImageSrc(im) {
  if (im == null || im === '') return ''
  const s = typeof im === 'string' ? im : String(im)
  if (s.startsWith('/uploads')) return mediaUrl(s)
  if (s.startsWith('http') || s.startsWith('data:') || s.startsWith('blob:')) return s
  return s
}

/** Logged-in customer: `{ token, user }` from server, or legacy `{ name, email }`. */
export function getCarRentalUser() {
  try {
    const raw = localStorage.getItem('carRentalUser')
    if (!raw) return null
    const data = JSON.parse(raw)
    if (data?.user?.email) return { ...data.user, token: data.token }
    if (data?.email) return data
    return null
  } catch {
    return null
  }
}

export function getStoredAuth() {
  try {
    const raw = localStorage.getItem('carRentalUser')
    if (!raw) return null
    const data = JSON.parse(raw)
    if (!data?.token) return null
    return data
  } catch {
    return null
  }
}

export function setStoredAuth({ token, user }) {
  localStorage.setItem('carRentalUser', JSON.stringify({ token, user }))
}

export function clearStoredAuth() {
  localStorage.removeItem('carRentalUser')
}

export function authHeaders() {
  const auth = getStoredAuth()
  if (!auth?.token) return {}
  return { Authorization: auth.token }
}

export async function apiFetch(path, { method = 'GET', body, headers: extra = {} } = {}) {
  if (!API_BASE) {
    throw new Error('VITE_API_URL is not set in .env')
  }
  const isForm = typeof FormData !== 'undefined' && body instanceof FormData
  const headers = { ...authHeaders(), ...extra }
  if (!isForm && body != null && method !== 'GET') {
    headers['Content-Type'] = 'application/json'
  }
  const res = await fetch(`${API_BASE}${path}`, {
    method,
    headers,
    body: body == null ? undefined : isForm ? body : JSON.stringify(body),
  })
  const data = await res.json().catch(() => ({}))
  if (!res.ok) {
    throw new Error(data.message || data.error || res.statusText || 'Request failed')
  }
  if (data && data.success === false) {
    throw new Error(data.message || 'Request failed')
  }
  return data
}
