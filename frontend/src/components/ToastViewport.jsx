import { useSyncExternalStore } from 'react'
import { X } from 'lucide-react'
import { dismissToast, getToasts, subscribeToToasts } from '../lib/toasts'

export default function ToastViewport() {
  const toasts = useSyncExternalStore(subscribeToToasts, getToasts, getToasts)

  return (
    <div
      aria-live="assertive"
      className="fixed right-4 top-4 z-100 flex w-[min(24rem,calc(100vw-2rem))] flex-col gap-3"
    >
      {toasts.map((toast) => (
        <div
          key={toast.id}
          role="alert"
          className="flex items-start gap-3 rounded-xl border border-red-800 bg-red-700 px-4 py-3 text-sm text-white shadow-lg"
        >
          <p className="min-w-0 flex-1">{toast.message}</p>
          <button
            type="button"
            onClick={() => dismissToast(toast.id)}
            aria-label="Fermer la notification"
            className="shrink-0 rounded-md p-1 text-white hover:bg-red-800"
          >
            <X size={16} />
          </button>
        </div>
      ))}
    </div>
  )
}
