import type { ReactNode } from 'react'
import { formatCentimes, formatDate, formatDateHeure, formatEuros, formatHoraires } from '../../../shared/lib/format.ts'
import { montantEnCentimes } from '../../../shared/lib/montant.ts'
import { coutsEvenement } from '../rentabilite.ts'
import type { Evenement } from '../schemas.ts'

function Ligne({ label, valeur, style = '' }: { label: ReactNode; valeur: ReactNode; style?: string }) {
  return (
    <div className={`flex justify-between border-b border-line px-3.5 py-2 tabular-nums last:border-b-0 ${style}`}>
      <span className="inline-flex items-center gap-2">{label}</span>
      <span>{valeur}</span>
    </div>
  )
}

const TOTAL = 'bg-surface-2 font-semibold'
const SOUS_LIGNE = 'text-[0.9rem] text-muted'

/** Contenu du tiroir de détail : informations, rentabilité, notes. */
export function EvenementDetail({ evenement }: { evenement: Evenement }) {
  const marge = montantEnCentimes(evenement.marge)
  const horaires = formatHoraires(evenement.heureDebut, evenement.heureFin)
  const dates =
    evenement.dateFin !== evenement.dateDebut
      ? `${formatDate(evenement.dateDebut)} → ${formatDate(evenement.dateFin)}`
      : formatDate(evenement.dateDebut)

  return (
    <>
      <dl className="mb-6 grid grid-cols-1 gap-x-4 gap-y-0.5 sm:grid-cols-[140px_1fr] sm:gap-y-2">
        <dt className="text-sm text-muted">Dates</dt>
        <dd className="mb-2 sm:mb-0">{dates}</dd>
        {horaires !== null && (
          <>
            <dt className="text-sm text-muted">Horaires</dt>
            <dd className="mb-2 sm:mb-0">{horaires}</dd>
          </>
        )}
        <dt className="text-sm text-muted">Lieu</dt>
        <dd className="mb-2 wrap-anywhere sm:mb-0">
          {evenement.lieu}, {evenement.ville}
        </dd>
        <dt className="text-sm text-muted">Organisateur</dt>
        <dd className="mb-2 wrap-anywhere sm:mb-0">{evenement.organisateurNom}</dd>
        <dt className="text-sm text-muted">Contact</dt>
        <dd className="wrap-anywhere">{evenement.organisateurContact ?? <span className="text-muted">—</span>}</dd>
      </dl>

      <h3 className="mb-3 text-[0.95rem] font-semibold">Rentabilité</h3>
      <div className="mb-6 overflow-hidden rounded-xl border border-line">
        <Ligne
          style={SOUS_LIGNE}
          label={
            <>
              <i className="size-2 rounded-full bg-cb" />
              Paiements CB
            </>
          }
          valeur={formatEuros(evenement.paiementCb)}
        />
        <Ligne
          style={SOUS_LIGNE}
          label={
            <>
              <i className="size-2 rounded-full bg-cash" />
              Paiements espèces
            </>
          }
          valeur={formatEuros(evenement.paiementEspeces)}
        />
        <Ligne style={TOTAL} label="Chiffre d’affaires" valeur={formatEuros(evenement.chiffreAffaires)} />
        <Ligne label="Prix de l’emplacement" valeur={`− ${formatEuros(evenement.prix)}`} />
        <Ligne label="Repas" valeur={`− ${formatEuros(evenement.coutRepas)}`} />
        <Ligne label="Déplacement" valeur={`− ${formatEuros(evenement.coutDeplacement)}`} />
        <Ligne label="Hébergement" valeur={`− ${formatEuros(evenement.coutHebergement)}`} />
        <Ligne style={TOTAL} label="Total des coûts" valeur={`− ${formatCentimes(coutsEvenement(evenement))}`} />
        <Ligne
          style={`text-[1.05rem] font-bold ${marge < 0 ? 'text-danger' : marge > 0 ? 'text-success' : ''}`}
          label="Marge"
          valeur={formatCentimes(marge)}
        />
      </div>

      {evenement.description !== null && (
        <>
          <h3 className="mb-3 text-[0.95rem] font-semibold">Notes</h3>
          <p className="mb-6 rounded-lg bg-surface-2 px-4 py-3 whitespace-pre-wrap">{evenement.description}</p>
        </>
      )}

      <p className="text-xs text-muted">
        Créé le {formatDateHeure(evenement.createdAt)} · Modifié le {formatDateHeure(evenement.updatedAt)}
      </p>
    </>
  )
}
