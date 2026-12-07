import type { MouseEvent, ReactNode } from 'react'
import { IconButton } from '../../../shared/components/IconButton.tsx'
import {
  dureeJours,
  formatCentimes,
  formatDate,
  formatHoraires,
  formatPeriode,
  partiesDate,
} from '../../../shared/lib/format.ts'
import { montantEnCentimes } from '../../../shared/lib/montant.ts'
import type { Evenement, StatutEvenement } from '../schemas.ts'
import { RepartitionPaiements } from './RepartitionPaiements.tsx'
import { StatutBadge } from './StatutBadge.tsx'

const BORDURE_PAR_STATUT: Record<StatutEvenement, string> = {
  prevu: 'border-primary',
  termine: 'border-success',
  annule: 'border-muted opacity-70',
}

interface EvenementCardProps {
  evenement: Evenement
  /** Ligne « commandes » fournie par la page (la feature commandes n'est pas connue ici). */
  commandes?: ReactNode
  onOpen: () => void
  onEdit: () => void
  onDelete: () => void
}

function couleurMarge(evenement: Evenement, marge: number): string {
  if (evenement.statut !== 'termine') {
    return 'text-muted'
  }
  return marge < 0 ? 'text-danger' : marge > 0 ? 'text-success' : ''
}

export function EvenementCard({ evenement, commandes, onOpen, onEdit, onDelete }: EvenementCardProps) {
  const date = partiesDate(evenement.dateDebut)
  const jours = dureeJours(evenement.dateDebut, evenement.dateFin)
  const marge = montantEnCentimes(evenement.marge)

  // Toute la carte est cliquable ; liens et boutons gardent leur propre action,
  // et une sélection de texte n'ouvre pas le détail.
  function handleClick(event: MouseEvent<HTMLElement>) {
    const target = event.target as HTMLElement
    if (target.closest('a, button') || window.getSelection()?.toString()) {
      return
    }
    onOpen()
  }

  return (
    <article
      onClick={handleClick}
      className={`flex min-w-0 cursor-pointer flex-col gap-4 rounded-xl border bg-surface p-4 transition hover:-translate-y-0.5 hover:shadow-card has-[[data-open]:focus-visible]:outline-2 has-[[data-open]:focus-visible]:outline-offset-2 has-[[data-open]:focus-visible]:outline-primary ${BORDURE_PAR_STATUT[evenement.statut]}`}
    >
      <div className="grid grid-cols-[auto_1fr_auto] items-start gap-3.5">
        <div
          aria-hidden="true"
          className="flex w-13.5 flex-col items-center justify-center rounded-[10px] bg-primary-soft py-1.5 leading-tight text-primary-ink"
        >
          <span className="font-display text-[1.35rem] font-bold tabular-nums">{date.jour}</span>
          <span className="text-[0.72rem] font-semibold tracking-wide uppercase">{date.mois}</span>
          <span className="text-[0.68rem] opacity-80">{date.annee}</span>
        </div>
        <div className="min-w-0">
          <h3 className="font-display text-[1.02rem]/snug font-semibold">
            {/* Bouton = point d'entrée clavier de la carte. */}
            <button
              type="button"
              data-open
              onClick={onOpen}
              className={`line-clamp-2 cursor-pointer text-left wrap-anywhere focus-visible:outline-none ${evenement.statut === 'annule' ? 'line-through decoration-muted' : ''}`}
            >
              {evenement.titre}
            </button>
          </h3>
          <p className="mt-0.5 truncate text-[0.8rem] text-muted">
            {evenement.ville} · {evenement.lieu}
          </p>
          <p className="mt-0.5 text-[0.8rem] text-muted">
            {[
              jours > 1
                ? `${formatPeriode(evenement.dateDebut, evenement.dateFin)} · ${jours} jours`
                : formatDate(evenement.dateDebut),
              formatHoraires(evenement.heureDebut, evenement.heureFin),
            ]
              .filter(Boolean)
              .join(' · ')}
          </p>
        </div>
        <StatutBadge statut={evenement.statut} />
      </div>

      <div className="flex flex-col gap-2 rounded-[10px] bg-surface-2 px-3.5 py-3">
        <div className="flex items-baseline justify-between gap-2 text-[0.8rem] text-muted">
          <span>Chiffre d’affaires</span>
          <strong className="font-display text-[1.15rem] text-ink tabular-nums">
            {formatCentimes(montantEnCentimes(evenement.chiffreAffaires))}
          </strong>
        </div>
        <RepartitionPaiements paiementCb={evenement.paiementCb} paiementEspeces={evenement.paiementEspeces} />
      </div>

      {commandes}

      <div className="mt-auto flex items-center justify-between gap-2 border-t border-line pt-3">
        <div className={`flex flex-col leading-tight ${couleurMarge(evenement, marge)}`}>
          <span className="text-[0.72rem] font-semibold tracking-wide text-muted uppercase">
            {evenement.statut === 'prevu' ? 'Marge prévisionnelle' : 'Marge'}
          </span>
          <strong className="font-display text-[1.1rem] tabular-nums">{formatCentimes(marge)}</strong>
        </div>
        <div className="flex gap-1">
          <IconButton label={`Modifier ${evenement.titre}`} onClick={onEdit}>
            ✎
          </IconButton>
          <IconButton label={`Supprimer ${evenement.titre}`} onClick={onDelete}>
            🗑
          </IconButton>
        </div>
      </div>
    </article>
  )
}
