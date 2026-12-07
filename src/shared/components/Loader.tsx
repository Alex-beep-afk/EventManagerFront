interface LoaderProps {
  label?: string
}

export function Loader({ label = 'Chargement…' }: LoaderProps) {
  return (
    <p role="status" aria-live="polite" className="p-8 text-center text-muted">
      {label}
    </p>
  )
}
