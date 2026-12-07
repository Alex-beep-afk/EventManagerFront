import { apiFetch, apiRequest, toSearchParams } from '../../shared/lib/apiClient.ts'
import type { Collection } from '../../shared/types/api.ts'
import { ORDRE_PAR_DEFAUT, type EvenementFiltres } from './filtres.ts'
import { EvenementCollectionSchema, EvenementSchema, type Evenement, type EvenementInput } from './schemas.ts'

const RESOURCE = '/api/evenements'

/** Taille de page de la liste (défaut de l'API). */
export const EVENEMENTS_PAR_PAGE = 30
/** Maximum autorisé par l'API, utilisé pour tout récupérer en un minimum d'appels. */
const MAX_PAR_PAGE = 100
/** Garde-fou contre une boucle infinie si l'API renvoyait un total incohérent. */
const MAX_PAGES = 50

function query(filtres: EvenementFiltres, page: number, itemsPerPage: number): string {
  const [champ, sens] = (filtres.ordre ?? ORDRE_PAR_DEFAUT).split(':')
  return toSearchParams({
    titre: filtres.titre,
    ville: filtres.ville,
    organisateurNom: filtres.organisateurNom,
    statut: filtres.statut,
    'dateDebut[after]': filtres.dateDebutApres,
    'dateDebut[before]': filtres.dateDebutAvant,
    [`order[${champ}]`]: sens,
    page,
    itemsPerPage,
  })
}

export function fetchEvenements(
  filtres: EvenementFiltres,
  page: number,
  signal?: AbortSignal,
): Promise<Collection<Evenement>> {
  return apiRequest(`${RESOURCE}${query(filtres, page, EVENEMENTS_PAR_PAGE)}`, EvenementCollectionSchema, { signal })
}

/** Tous les événements correspondant aux filtres (toutes pages), pour les statistiques. */
export async function fetchTousEvenements(filtres: EvenementFiltres, signal?: AbortSignal): Promise<Evenement[]> {
  const tous: Evenement[] = []
  for (let page = 1; page <= MAX_PAGES; page++) {
    const { member, totalItems } = await apiRequest(
      `${RESOURCE}${query(filtres, page, MAX_PAR_PAGE)}`,
      EvenementCollectionSchema,
      { signal },
    )
    tous.push(...member)
    if (member.length === 0 || tous.length >= totalItems) {
      break
    }
  }
  return tous
}

export function fetchEvenement(id: number, signal?: AbortSignal): Promise<Evenement> {
  return apiRequest(`${RESOURCE}/${id}`, EvenementSchema, { signal })
}

export function createEvenement(input: EvenementInput): Promise<Evenement> {
  return apiRequest(RESOURCE, EvenementSchema, { method: 'POST', body: input })
}

export function updateEvenement(id: number, input: Partial<EvenementInput>): Promise<Evenement> {
  return apiRequest(`${RESOURCE}/${id}`, EvenementSchema, { method: 'PATCH', body: input })
}

export async function deleteEvenement(id: number): Promise<void> {
  await apiFetch(`${RESOURCE}/${id}`, { method: 'DELETE' })
}
