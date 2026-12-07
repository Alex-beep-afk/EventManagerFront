import type { ReactNode } from 'react'

interface IconButtonProps {
  /** Libellé accessible (lu par les lecteurs d'écran, affiché au survol). */
  label: string
  onClick: () => void
  children: ReactNode
}

export function IconButton({ label, onClick, children }: IconButtonProps) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={onClick}
      className="grid size-8 shrink-0 cursor-pointer place-items-center rounded-lg text-muted transition-colors hover:bg-surface-2 hover:text-ink"
    >
      <span aria-hidden="true">{children}</span>
    </button>
  )
}
