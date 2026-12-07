// Espace fine insécable (U+202F) et espace insécable (U+00A0), insérées par Intl.
const INSECABLES = new RegExp(`[${String.fromCharCode(0x202f, 0x00a0)}]`, 'g')

/** Remplace les espaces insécables d'un texte formaté par Intl par des espaces, pour comparer. */
export function sansInsecables(valeur: string | null | undefined): string | undefined {
  return valeur?.replace(INSECABLES, ' ')
}
