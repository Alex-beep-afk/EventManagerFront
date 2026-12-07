/** Date du jour au format de l'API (`YYYY-MM-DD`), dans le fuseau local de l'utilisateur. */
export function dateDuJour(): string {
  const maintenant = new Date()
  const mois = String(maintenant.getMonth() + 1).padStart(2, '0')
  const jour = String(maintenant.getDate()).padStart(2, '0')
  return `${maintenant.getFullYear()}-${mois}-${jour}`
}
