import { useSyncExternalStore } from 'react'
import { X } from 'lucide-react'
import { dismissToast, getToasts, subscribeToToasts } from '../lib/toasts'

export default function ToastViewport() {
  const toasts = useSyncExternalStore(subscribeToToasts, getToasts, getToasts)

  return (
    <div
      className="fixed right-4 top-4 z-100 flex w-[min(24rem,calc(100vw-2rem))] flex-col gap-3"
    >
      {toasts.map((toast) => (
        <div
          key={toast.id}
          role={toast.type === 'success' ? 'status' : 'alert'}
          className={`flex items-start gap-3 rounded-xl px-4 py-3 text-sm text-white shadow-lg ${
            toast.type === 'success'
              ? 'border border-green-700 bg-green-700'
              : 'border border-red-800 bg-red-700'
          }`}
        >
          <p className="min-w-0 flex-1">{toast.message}</p>
          <button
            type="button"
            onClick={() => dismissToast(toast.id)}
            aria-label="Fermer la notification"
            className={`shrink-0 rounded-md p-1 text-white ${
              toast.type === 'success' ? 'hover:bg-green-800' : 'hover:bg-red-800'
            }`}
          >
            <X size={16} />
          </button>
        </div>
      ))}
    </div>
  )
}
