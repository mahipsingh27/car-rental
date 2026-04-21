const KEY = 'adminBookingsList'

export function loadAdminBookings() {
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? parsed : null
  } catch {
    return null
  }
}

export function saveAdminBookings(list) {
  localStorage.setItem(KEY, JSON.stringify(list))
}

export function getBookingsForAdmin() {
  const stored = loadAdminBookings()
  if (stored) return stored
  return []
}
