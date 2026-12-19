import type { MouseEvent } from 'react'
import { Link } from 'react-router'
import { Button } from '../../../shared/components/Button.tsx'
import { IconButton } from '../../../shared/components/IconButton.tsx'
import { formatDate, formatEuros } from '../../../shared/lib/format.ts'
import { LIBELLES_STATUT_COMMANDE, libelleCanal, type Commande, type StatutCommande } from '../schemas.ts'
import { infoDeadline, statutSuivant, type TypeDeadline } from '../suivi.ts'
import { StatutCommandeBadge } from './StatutCommandeBadge.tsx'

const BORDURE_PAR_STATUT: Record<StatutCommande, string> = {
  passee: 'border-primary',
  faite: 'border-info',
  envoyee: 'border-violet',
  recue: 'border-success',
}

const STYLE_DEADLINE: Record<TypeDeadline, string> = {
  retard: 'rounded-md bg-danger-soft px-2 py-1 font-semibold text-danger',
  proche: 'rounded-md bg-primary-soft px-2 py-1 font-semibold text-primary-ink',
  ok: 'font-medium text-muted',
  aucune: 'font-medium text-muted',
  envoyee: 'font-medium text-success',
}

const LIEN = 'text-ink underline decoration-primary underline-offset-2 hover:text-primary-ink'

interface CommandeCardProps {
  commande: Commande
  /** Événement d'une commande de stand : lien qui filtre la liste ; `null` = événement introuvable. */
  evenement?: { titre: string; href: string } | null
  aujourdhui: string
  /** Passage au statut suivant en cours (bouton désactivé). */
  avancementEnCours: boolean
  onEdit: () => void
  onAdvance: () => void
  onDelete: () => void
}

export function CommandeCard({
  commande,
  evenement,
  aujourdhui,
  avancementEnCours,
  onEdit,
  onAdvance,
  onDelete,
}: CommandeCardProps) {
  const suivant = statutSuivant(commande.statut)
  const deadline = infoDeadline(commande, aujourdhui)

  // Toute la carte ouvre le formulaire ; liens (tél., email, événement) et boutons gardent leur action.
  function handleClick(event: MouseEvent<HTMLElement>) {
    const target = event.target as HTMLElement
    if (target.closest('a, button') || window.getSelection()?.toString()) {
      return
    }
    onEdit()
  }

  return (
    <article
      onClick={handleClick}
      className={`flex min-w-0 cursor-pointer flex-col gap-3 rounded-xl border bg-surface px-4.5 py-4 transition hover:-translate-y-0.5 hover:shadow-card has-[[data-open]:focus-visible]:outline-2 has-[[data-open]:focus-visible]:outline-offset-2 has-[[data-open]:focus-visible]:outline-primary ${BORDURE_PAR_STATUT[commande.statut]}`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="font-display text-[1.02rem]/snug font-semibold">
            {/* Bouton = point d'entrée clavier de la carte. */}
            <button
              type="button"
              data-open
              onClick={onEdit}
              className="cursor-pointer text-left wrap-anywhere focus-visible:outline-none"
            >
              {commande.clientNom}
            </button>
          </h3>
          <p className="mt-0.5 font-medium wrap-anywhere">{commande.article}</p>
        </div>
        <div className="flex shrink-0 flex-col items-end gap-1.5">
          <StatutCommandeBadge statut={commande.statut} />
          {commande.montant !== null && (
            <span className="font-display font-bold whitespace-nowrap tabular-nums">
              {formatEuros(commande.montant)}
            </span>
          )}
        </div>
      </div>

      {commande.description !== null && (
        <p className="line-clamp-2 rounded-lg bg-surface-2 px-3 py-2 text-sm wrap-anywhere whitespace-pre-wrap text-muted">
          {commande.description}
        </p>
      )}

      <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-sm [&_dd]:min-w-0 [&_dd]:wrap-anywhere [&_dt]:text-muted">
        {commande.canal === 'evenement' ? (
          <>
            <dt>Événement</dt>
            <dd>
              {evenement === null ? (
                <span className="text-muted">Événement introuvable</span>
              ) : evenement === undefined ? (
                <span className="text-muted">…</span>
              ) : (
                <Link to={evenement.href} title="Voir les commandes de cet événement" className={LIEN}>
                  {evenement.titre}
                </Link>
              )}
            </dd>
          </>
        ) : (
          <>
            <dt>Canal</dt>
            <dd>
              <span className="inline-flex items-center rounded-full border border-line bg-surface-2 px-2 text-[0.8rem] font-medium whitespace-nowrap">
                {libelleCanal(commande.canal)}
              </span>
            </dd>
          </>
        )}
        <dt>Commandée le</dt>
        <dd>{formatDate(commande.dateCommande)}</dd>
        <dt>Téléphone</dt>
        <dd>
          <a href={`tel:${commande.telephone.replace(/[^\d+]/g, '')}`} className={LIEN}>
            {commande.telephone}
          </a>
        </dd>
        {commande.email !== null && (
          <>
            <dt>Email</dt>
            <dd>
              <a href={`mailto:${commande.email}`} className={LIEN}>
                {commande.email}
              </a>
            </dd>
          </>
        )}
        <dt>Adresse</dt>
        <dd className="whitespace-pre-line">{commande.adresse}</dd>
        {commande.numeroSuivi !== null && (
          <>
            <dt>N° de suivi</dt>
            <dd>{commande.numeroSuivi}</dd>
          </>
        )}
      </dl>

      <div className="mt-auto flex flex-wrap items-center justify-between gap-2 border-t border-line pt-3">
        {deadline === null ? (
          <span />
        ) : (
          <span className={`text-[0.8rem] tabular-nums ${STYLE_DEADLINE[deadline.type]}`}>{deadline.texte}</span>
        )}
        <div className="ml-auto flex items-center gap-1">
          {suivant !== null && (
            <Button size="sm" variant="ghost" onClick={onAdvance} disabled={avancementEnCours}>
              → {LIBELLES_STATUT_COMMANDE[suivant]}
            </Button>
          )}
          <IconButton label={`Modifier la commande de ${commande.clientNom}`} onClick={onEdit}>
            ✎
          </IconButton>
          <IconButton label={`Supprimer la commande de ${commande.clientNom}`} onClick={onDelete}>
            🗑
          </IconButton>
        </div>
      </div>
    </article>
  )
}
