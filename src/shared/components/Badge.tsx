import type { ReactNode } from 'react'

const TONS = {
  or: 'bg-primary-soft text-primary-ink',
  succes: 'bg-success-soft text-success',
  neutre: 'bg-neutral-soft text-muted line-through',
  info: 'bg-info-soft text-info',
  violet: 'bg-violet-soft text-violet',
} as const

export type TonBadge = keyof typeof TONS

/** Pastille de statut (la correspondance statut → ton est faite par chaque feature). */
export function Badge({ ton, children }: { ton: TonBadge; children: ReactNode }) {
  return (
    <span className={`inline-block rounded-full px-2 py-0.5 text-xs font-semibold whitespace-nowrap ${TONS[ton]}`}>
      {children}
    </span>
  )
}
