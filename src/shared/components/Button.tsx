import type { ComponentProps } from 'react'

const BASE =
  'inline-flex items-center justify-center gap-1.5 rounded-lg border border-transparent font-medium whitespace-nowrap ' +
  'cursor-pointer transition-colors disabled:cursor-progress disabled:opacity-55'

const VARIANTS = {
  primary: 'bg-primary font-semibold text-on-primary enabled:hover:bg-primary-hover',
  ghost: 'border-line bg-transparent text-ink enabled:hover:bg-surface-2',
  danger: 'bg-danger text-white',
  'danger-ghost': 'border-danger-soft bg-transparent text-danger enabled:hover:bg-danger-soft',
} as const

const SIZES = {
  md: 'px-4 py-2 text-sm',
  sm: 'px-2.5 py-1 text-xs',
} as const

interface ButtonProps extends Omit<ComponentProps<'button'>, 'className'> {
  variant?: keyof typeof VARIANTS
  size?: keyof typeof SIZES
  fullWidth?: boolean
}

/** `className` non exposé : les variantes garantissent un style cohérent sans conflit de classes. */
export function Button({
  variant = 'primary',
  size = 'md',
  fullWidth = false,
  type = 'button',
  ...props
}: ButtonProps) {
  const classes = `${BASE} ${VARIANTS[variant]} ${SIZES[size]}${fullWidth ? ' w-full' : ''}`
  return <button type={type} className={classes} {...props} />
}
