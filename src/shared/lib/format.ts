const eurosFormatter = new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR' })

// Les dates de l'API (`YYYY-MM-DD`) sont lues et formatées en UTC : aucun décalage d'un jour selon le fuseau.
const dateFormatter = new Intl.DateTimeFormat('fr-FR', { dateStyle: 'medium', timeZone: 'UTC' })
const jourFormatter = new Intl.DateTimeFormat('fr-FR', { day: 'numeric', timeZone: 'UTC' })
const jourMoisFormatter = new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'short', timeZone: 'UTC' })
const moisFormatter = new Intl.DateTimeFormat('fr-FR', { month: 'short', timeZone: 'UTC' })
const dateHeureFormatter = new Intl.DateTimeFormat('fr-FR', { dateStyle: 'medium', timeStyle: 'short' })

const MS_PAR_JOUR = 86_400_000

function dateUtc(isoDate: string): Date {
  return new Date(`${isoDate}T00:00:00Z`)
}

/** `"1234.50"` → `"1 234,50 €"`. Affichage uniquement : ne pas recalculer à partir du résultat. */
export function formatEuros(montant: string): string {
  return eurosFormatter.format(Number(montant))
}

/** `123450` → `"1 234,50 €"`. */
export function formatCentimes(centimes: number): string {
  return eurosFormatter.format(centimes / 100)
}

/** `"2026-06-13"` → `"13 juin 2026"`. */
export function formatDate(isoDate: string): string {
  return dateFormatter.format(dateUtc(isoDate))
}

/** Horodatage ISO (`createdAt`) → `"29 nov. 2026, 13:29"` (fuseau local). */
export function formatDateHeure(isoDateTime: string): string {
  return dateHeureFormatter.format(new Date(isoDateTime))
}

/** Pavé date des cartes : `{ jour: "08", mois: "juin", annee: "2026" }`. */
export function partiesDate(isoDate: string): { jour: string; mois: string; annee: string } {
  const date = dateUtc(isoDate)
  return {
    jour: String(date.getUTCDate()).padStart(2, '0'),
    mois: moisFormatter.format(date).replace('.', ''),
    annee: String(date.getUTCFullYear()),
  }
}

/** Nombre de jours inclusifs entre deux dates (1 si même jour). */
export function dureeJours(debut: string, fin: string): number {
  const jours = Math.round((dateUtc(fin).getTime() - dateUtc(debut).getTime()) / MS_PAR_JOUR) + 1
  return jours > 0 ? jours : 1
}

/**
 * Période compacte : `"13 → 14 juin 2026"`, `"30 mai → 1 juin 2026"`, `"28 déc. 2025 → 2 janv. 2026"`.
 * Une seule date si début = fin.
 */
export function formatPeriode(debut: string, fin: string): string {
  if (debut === fin) {
    return formatDate(debut)
  }
  const [a, b] = [dateUtc(debut), dateUtc(fin)]
  if (a.getUTCFullYear() !== b.getUTCFullYear()) {
    return `${formatDate(debut)} → ${formatDate(fin)}`
  }
  const gauche = a.getUTCMonth() === b.getUTCMonth() ? jourFormatter.format(a) : jourMoisFormatter.format(a)
  return `${gauche} → ${formatDate(fin)}`
}

/** `"09:30"` → `"9h30"`, `"18:00"` → `"18h"`. */
export function formatHeure(heure: string): string {
  const [heures = '', minutes = ''] = heure.split(':')
  return `${Number(heures)}h${minutes === '00' ? '' : minutes}`
}

/** Horaires facultatifs : `"10h – 18h30"`, `"dès 10h"`, `"jusqu’à 18h30"`, ou `null` sans aucune heure. */
export function formatHoraires(heureDebut: string | null, heureFin: string | null): string | null {
  if (heureDebut !== null && heureFin !== null) {
    return `${formatHeure(heureDebut)} – ${formatHeure(heureFin)}`
  }
  if (heureDebut !== null) {
    return `dès ${formatHeure(heureDebut)}`
  }
  return heureFin !== null ? `jusqu’à ${formatHeure(heureFin)}` : null
}

/** `pluriel(2, 'commande', 'commandes')` → `"2 commandes"`. */
export function pluriel(nombre: number, singulier: string, plurielForme: string): string {
  return `${nombre} ${nombre > 1 ? plurielForme : singulier}`
}
