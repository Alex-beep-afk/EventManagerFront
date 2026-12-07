const MS_PAR_JOUR = 86_400_000

/** Date du jour au format de l'API (`YYYY-MM-DD`), dans le fuseau local de l'utilisateur. */
export function dateDuJour(): string {
  const maintenant = new Date()
  const mois = String(maintenant.getMonth() + 1).padStart(2, '0')
  const jour = String(maintenant.getDate()).padStart(2, '0')
  return `${maintenant.getFullYear()}-${mois}-${jour}`
}

/** Nombre de jours de `debut` à `fin` (négatif si `fin` est avant `debut`). Dates `YYYY-MM-DD`. */
export function ecartJours(debut: string, fin: string): number {
  return Math.round((Date.parse(`${fin}T00:00:00Z`) - Date.parse(`${debut}T00:00:00Z`)) / MS_PAR_JOUR)
}
