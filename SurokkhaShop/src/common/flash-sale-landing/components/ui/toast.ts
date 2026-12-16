type ToastItem = { id: number; type: 'success' | 'error' | 'info'; message: string }
type Listener = (item: ToastItem) => void

const listeners = new Set<Listener>()
let nextId = 1

// Emits a toast notification to the mounted OfferLandingPage toast host
const emit = (type: ToastItem['type'], message: string) => {
  const item: ToastItem = { id: nextId++, type, message }
  listeners.forEach((fn) => fn(item))
}

// Subscribes to offer-landing toast notifications
export const subscribeToast = (fn: Listener) => {
  listeners.add(fn)
  return () => {
    listeners.delete(fn)
  }
}

export const toast = {
  success: (msg: string) => emit('success', msg),
  error: (msg: string) => emit('error', msg),
  info: (msg: string) => emit('info', msg),
}
