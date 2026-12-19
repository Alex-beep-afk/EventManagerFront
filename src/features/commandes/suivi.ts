import { ecartJours } from '../../shared/lib/dates.ts'
import { formatDate, pluriel } from '../../shared/lib/format.ts'
import { montantEnCentimes } from '../../shared/lib/montant.ts'
import { STATUTS_COMMANDE, type Commande, type StatutCommande } from './schemas.ts'

/** Au-delà de ce nombre de jours, une deadline n'est plus signalée comme proche. */
const DEADLINE_PROCHE_JOURS = 3

/** Statut suivant dans le cycle passée → faite → envoyée → reçue (`null` en fin de cycle). */
export function statutSuivant(statut: StatutCommande): StatutCommande | null {
  return STATUTS_COMMANDE[STATUTS_COMMANDE.indexOf(statut) + 1] ?? null
}

export function estExpediee(statut: StatutCommande): boolean {
  return statut === 'envoyee' || statut === 'recue'
}

export type TypeDeadline = 'retard' | 'proche' | 'ok' | 'aucune' | 'envoyee'

export interface InfoDeadline {
  type: TypeDeadline
  texte: string
}

/** Indication de délai d'une commande : en retard, J-n, date, ou date d'envoi une fois expédiée. */
export function infoDeadline(
  commande: Pick<Commande, 'statut' | 'deadline' | 'dateEnvoi'>,
  aujourdhui: string,
): InfoDeadline | null {
  if (estExpediee(commande.statut)) {
    return commande.dateEnvoi === null
      ? null
      : { type: 'envoyee', texte: `Envoyée le ${formatDate(commande.dateEnvoi)}` }
  }
  if (commande.deadline === null) {
    return { type: 'aucune', texte: 'Pas de deadline' }
  }
  const restant = ecartJours(aujourdhui, commande.deadline)
  const date = formatDate(commande.deadline)
  if (restant < 0) {
    return { type: 'retard', texte: `En retard de ${pluriel(-restant, 'jour', 'jours')} · ${date}` }
  }
  if (restant === 0) {
    return { type: 'proche', texte: 'Deadline aujourd’hui' }
  }
  if (restant <= DEADLINE_PROCHE_JOURS) {
    return { type: 'proche', texte: `J-${restant} · ${date}` }
  }
  return { type: 'ok', texte: `Deadline ${date}` }
}

export function compterParStatut(commandes: Pick<Commande, 'statut'>[]): Record<StatutCommande, number> {
  const compteurs: Record<StatutCommande, number> = { passee: 0, faite: 0, envoyee: 0, recue: 0 }
  for (const { statut } of commandes) {
    compteurs[statut] += 1
  }
  return compteurs
}

export interface ResumeCommandes {
  nombre: number
  enRetard: number
  nombreEnLigne: number
  nombreSurStand: number
  /** Ventes en centimes ; une commande sans montant (facultatif sur un stand) compte pour 0. */
  ventesEnLigne: number
  /** Déjà comptées dans le CA des événements : ne pas les y ajouter. */
  ventesSurStand: number
}

function sommeCentimes(commandes: Pick<Commande, 'montant'>[]): number {
  return commandes.reduce((total, c) => total + (c.montant === null ? 0 : montantEnCentimes(c.montant)), 0)
}

export function resumerCommandes(
  commandes: Pick<Commande, 'canal' | 'montant' | 'statut' | 'deadline' | 'dateEnvoi'>[],
  aujourdhui: string,
): ResumeCommandes {
  const enLigne = commandes.filter((c) => c.canal !== 'evenement')
  const surStand = commandes.filter((c) => c.canal === 'evenement')
  return {
    nombre: commandes.length,
    enRetard: commandes.filter((c) => infoDeadline(c, aujourdhui)?.type === 'retard').length,
    nombreEnLigne: enLigne.length,
    nombreSurStand: surStand.length,
    ventesEnLigne: sommeCentimes(enLigne),
    ventesSurStand: sommeCentimes(surStand),
  }
}
