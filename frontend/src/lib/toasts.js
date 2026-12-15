let toasts = []
let nextToastId = 0
let lastToast = { message: '', type: 'error', shownAt: 0 }
const listeners = new Set()

function emitChange() {
  listeners.forEach((listener) => listener())
}

export function subscribeToToasts(listener) {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

export function getToasts() {
  return toasts
}

export function dismissToast(id) {
  toasts = toasts.filter((toast) => toast.id !== id)
  emitChange()
}

export function showToast(message, type = 'error') {
  if (!message) return

  const now = Date.now()
  if (lastToast.message === message && lastToast.type === type && now - lastToast.shownAt < 2000) return

  lastToast = { message, type, shownAt: now }
  const id = ++nextToastId
  toasts = [...toasts, { id, message, type }]
  emitChange()
  window.setTimeout(() => dismissToast(id), 6000)
}

export function showSuccessToast(message) {
  showToast(message, 'success')
}
