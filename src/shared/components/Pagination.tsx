import { Button } from './Button.tsx'

interface PaginationProps {
  page: number
  pages: number
  onChange: (page: number) => void
}

export function Pagination({ page, pages, onChange }: PaginationProps) {
  return (
    <nav aria-label="Pagination" className="flex items-center justify-between gap-4 border-t border-line px-5 py-3">
      <Button variant="ghost" onClick={() => onChange(page - 1)} disabled={page <= 1}>
        ← Précédent
      </Button>
      <span className="text-muted">
        Page {page} / {pages}
      </span>
      <Button variant="ghost" onClick={() => onChange(page + 1)} disabled={page >= pages}>
        Suivant →
      </Button>
    </nav>
  )
}
