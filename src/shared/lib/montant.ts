/**
 * Les montants de l'API sont des chaînes décimales (`"150.00"`, `"-12.50"` pour une marge).
 * Les calculs se font en centimes entiers pour éviter les erreurs d'arrondi des flottants
 * (0.1 + 0.2 !== 0.3).
 */
const MONTANT_REGEX = /^(-?)(\d+)(?:\.(\d{1,2}))?$/

export function montantEnCentimes(montant: string): number {
  const match = MONTANT_REGEX.exec(montant.trim())
  if (!match) {
    throw new Error(`Montant invalide : "${montant}"`)
  }
  const [, signe, euros, decimales = ''] = match
  const centimes = Number(euros) * 100 + Number(decimales.padEnd(2, '0'))
  return signe === '-' ? -centimes : centimes
}

export function centimesEnMontant(centimes: number): string {
  if (!Number.isInteger(centimes)) {
    throw new Error(`Nombre de centimes non entier : ${centimes}`)
  }
  const signe = centimes < 0 ? '-' : ''
  const absolu = Math.abs(centimes)
  const euros = Math.trunc(absolu / 100)
  const reste = String(absolu % 100).padStart(2, '0')
  return `${signe}${euros}.${reste}`
}

/** Part entière en % de `part` dans `total` (0 si total nul). */
export function pourcentage(part: number, total: number): number {
  return total > 0 ? Math.round((part / total) * 100) : 0
}

export function sommeMontants(montants: string[]): string {
  return centimesEnMontant(montants.reduce((total, montant) => total + montantEnCentimes(montant), 0))
}
