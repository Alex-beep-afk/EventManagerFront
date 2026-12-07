import { Link } from 'react-router'
import { pluriel } from '../../../shared/lib/format.ts'
import type { Evenement } from '../../../features/evenements/schemas.ts'

interface CommandesLinkProps {
  evenement: Evenement
  nombre: number
}

/** Ligne « commandes » d'une carte événement : lien vers les commandes du stand (ou pour en ajouter une). */
export function CommandesLink({ evenement, nombre }: CommandesLinkProps) {
  if (evenement.statut === 'annule' && nombre === 0) {
    return null
  }

  const vide = nombre === 0
  return (
    <Link
      to={`/commandes?evenement=${evenement.id}${vide ? '&nouvelle=1' : ''}`}
      className={`flex items-center justify-between gap-2 rounded-lg border px-3 py-2 text-sm transition-colors ${
        vide
          ? 'border-dashed border-line font-medium text-muted hover:border-primary-border hover:text-primary-ink'
          : 'border-primary-border bg-primary-soft font-semibold text-primary-ink hover:border-primary'
      }`}
    >
      <span className="inline-flex items-center gap-1.5">
        <span aria-hidden="true">🛍</span>
        {vide ? 'Aucune commande' : pluriel(nombre, 'commande passée', 'commandes passées')}
      </span>
      <span className="text-[0.8rem] whitespace-nowrap">{vide ? '+ Ajouter' : 'Voir →'}</span>
    </Link>
  )
}
