let toasts = []
let nextToastId = 0
let lastToast = { message: '', shownAt: 0 }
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

export function showToast(message) {
  if (!message) return

  const now = Date.now()
  if (lastToast.message === message && now - lastToast.shownAt < 2000) return

  lastToast = { message, shownAt: now }
  const id = ++nextToastId
  toasts = [...toasts, { id, message }]
  emitChange()
  window.setTimeout(() => dismissToast(id), 6000)
}
