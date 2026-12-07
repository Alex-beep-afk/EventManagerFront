import { montantEnCentimes } from '../../shared/lib/montant.ts'
import { montantSaisiSchema } from '../../shared/types/api.ts'
import type { Evenement } from './schemas.ts'

/** Tous les calculs sont en centimes entiers (pas d'erreur d'arrondi flottant). */
type LigneRentabilite = Pick<
  Evenement,
  | 'dateDebut'
  | 'prix'
  | 'coutRepas'
  | 'coutDeplacement'
  | 'coutHebergement'
  | 'paiementCb'
  | 'paiementEspeces'
  | 'chiffreAffaires'
  | 'marge'
>

export interface Totaux {
  nombre: number
  chiffreAffaires: number
  paiementsCb: number
  paiementsEspeces: number
  couts: number
  marge: number
}

export interface LigneAnnuelle extends Totaux {
  annee: string
}

type Couts = Pick<Evenement, 'prix' | 'coutRepas' | 'coutDeplacement' | 'coutHebergement'>

/** Coûts d'un événement : prix de l'emplacement + repas + déplacement + hébergement. */
export function coutsEvenement(evenement: Couts): number {
  return [evenement.prix, evenement.coutRepas, evenement.coutDeplacement, evenement.coutHebergement].reduce(
    (total, montant) => total + montantEnCentimes(montant),
    0,
  )
}

const TOTAUX_VIDES: Totaux = { nombre: 0, chiffreAffaires: 0, paiementsCb: 0, paiementsEspeces: 0, couts: 0, marge: 0 }

function ajouter(totaux: Totaux, evenement: LigneRentabilite): Totaux {
  return {
    nombre: totaux.nombre + 1,
    chiffreAffaires: totaux.chiffreAffaires + montantEnCentimes(evenement.chiffreAffaires),
    paiementsCb: totaux.paiementsCb + montantEnCentimes(evenement.paiementCb),
    paiementsEspeces: totaux.paiementsEspeces + montantEnCentimes(evenement.paiementEspeces),
    couts: totaux.couts + coutsEvenement(evenement),
    marge: totaux.marge + montantEnCentimes(evenement.marge),
  }
}

/** Totaux d'une liste d'événements. Le filtrage (statut, dates…) est fait par l'appelant. */
export function calculerTotaux(evenements: LigneRentabilite[]): Totaux {
  return evenements.reduce(ajouter, TOTAUX_VIDES)
}

/** Marge moyenne par événement, en centimes arrondis ; `null` s'il n'y a aucun événement. */
export function margeMoyenne(totaux: Totaux): number | null {
  return totaux.nombre > 0 ? Math.round(totaux.marge / totaux.nombre) : null
}

/** Totaux par année de début, de la plus récente à la plus ancienne. */
export function comparerParAnnee(evenements: LigneRentabilite[]): LigneAnnuelle[] {
  const parAnnee = new Map<string, Totaux>()
  for (const evenement of evenements) {
    const annee = evenement.dateDebut.slice(0, 4)
    parAnnee.set(annee, ajouter(parAnnee.get(annee) ?? TOTAUX_VIDES, evenement))
  }
  return [...parAnnee.entries()]
    .map(([annee, totaux]) => ({ annee, ...totaux }))
    .toSorted((a, b) => b.annee.localeCompare(a.annee))
}

export type SaisieMontants = Pick<
  Record<keyof Evenement, string>,
  'prix' | 'coutRepas' | 'coutDeplacement' | 'coutHebergement' | 'paiementCb' | 'paiementEspeces'
>

/** Montant saisi → centimes ; une saisie vide ou invalide compte pour 0 (aperçu seulement). */
function saisieEnCentimes(valeur: string): number {
  return montantSaisiSchema.safeParse(valeur).success ? montantEnCentimes(valeur) : 0
}

/** Aperçu du formulaire : CA (CB + espèces) et marge, calculés pendant la saisie. */
export function calculerApercu(saisie: SaisieMontants): { chiffreAffaires: number; marge: number } {
  const chiffreAffaires = saisieEnCentimes(saisie.paiementCb) + saisieEnCentimes(saisie.paiementEspeces)
  const couts = [saisie.prix, saisie.coutRepas, saisie.coutDeplacement, saisie.coutHebergement].reduce(
    (total, valeur) => total + saisieEnCentimes(valeur),
    0,
  )
  return { chiffreAffaires, marge: chiffreAffaires - couts }
}
