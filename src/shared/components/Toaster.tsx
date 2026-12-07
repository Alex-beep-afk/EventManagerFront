import { useSyncExternalStore } from 'react'
import { getToasts, subscribeToasts } from '../lib/toast.ts'

export function Toaster() {
  const toasts = useSyncExternalStore(subscribeToasts, getToasts)

  return (
    <div
      aria-live="polite"
      className="fixed right-4 bottom-4 z-100 flex max-w-[calc(100%-32px)] flex-col gap-2 pr-[env(safe-area-inset-right)] pb-[env(safe-area-inset-bottom)]"
    >
      {toasts.map((t) => (
        <div
          key={t.id}
          role={t.erreur ? 'alert' : 'status'}
          className={`animate-slide-in rounded-[10px] px-4 py-3 text-sm shadow-card ${t.erreur ? 'bg-danger text-white' : 'bg-ink text-bg'}`}
        >
          {t.message}
        </div>
      ))}
    </div>
  )
}
