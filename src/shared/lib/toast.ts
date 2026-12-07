/** Notifications éphémères (bas droite), observables avec `useSyncExternalStore`. */
export interface Toast {
  id: number
  message: string
  erreur: boolean
}

const DUREE_MS = { info: 3500, erreur: 6000 } as const

let toasts: readonly Toast[] = []
let prochainId = 1
const listeners = new Set<() => void>()

function notify(): void {
  for (const listener of listeners) {
    listener()
  }
}

export function fermerToast(id: number): void {
  toasts = toasts.filter((t) => t.id !== id)
  notify()
}

export function toast(message: string, { erreur = false }: { erreur?: boolean } = {}): void {
  const id = prochainId++
  toasts = [...toasts, { id, message, erreur }]
  notify()
  setTimeout(() => fermerToast(id), erreur ? DUREE_MS.erreur : DUREE_MS.info)
}

export function getToasts(): readonly Toast[] {
  return toasts
}

export function subscribeToasts(listener: () => void): () => void {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}
