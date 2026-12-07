import type { ReactNode } from 'react'

interface BrandProps {
  size?: 'md' | 'lg'
  children: ReactNode
}

const MARK_SIZES = {
  md: 'size-[34px] rounded-[9px] text-[0.85rem]',
  lg: 'size-[52px] rounded-[14px] text-[1.2rem]',
} as const

/** Logo « AD » doré + texte de marque. */
export function Brand({ size = 'md', children }: BrandProps) {
  return (
    <div className="flex min-w-0 items-center gap-2.5">
      <span
        aria-hidden="true"
        className={`grid shrink-0 place-items-center bg-linear-135 from-gold-light to-gold-dark font-display font-bold text-white text-shadow-xs ${MARK_SIZES[size]}`}
      >
        AD
      </span>
      {children}
    </div>
  )
}
