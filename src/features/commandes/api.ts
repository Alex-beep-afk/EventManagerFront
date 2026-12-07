import { apiFetch, apiRequest, toSearchParams } from '../../shared/lib/apiClient.ts'
import { evenementIri, type CommandeFiltres } from './filtres.ts'
import {
  CommandeCollectionSchema,
  CommandeSchema,
  type Commande,
  type CommandeInput,
  toCommandePayload,
} from './schemas.ts'

const RESOURCE = '/api/commandes'

/** Maximum autorisé par l'API, utilisé pour tout récupérer en un minimum d'appels. */
const MAX_PAR_PAGE = 100
/** Garde-fou contre une boucle infinie si l'API renvoyait un total incohérent. */
const MAX_PAGES = 50

/** Critères envoyés à l'API (le statut est filtré côté navigateur). */
export type CriteresCommandes = Omit<CommandeFiltres, 'statut'>

function query(criteres: CriteresCommandes, page: number): string {
  const [champ, sens] = criteres.ordre?.split(':') ?? []
  return toSearchParams({
    clientNom: criteres.clientNom,
    canal: criteres.canal,
    evenement: criteres.evenementId === undefined ? undefined : evenementIri(criteres.evenementId),
    ...(champ !== undefined ? { [`order[${champ}]`]: sens } : {}),
    page,
    itemsPerPage: MAX_PAR_PAGE,
  })
}

/** Toutes les commandes correspondant aux critères (toutes pages). Sans tri : celui de l'API (deadline). */
export async function fetchToutesCommandes(criteres: CriteresCommandes, signal?: AbortSignal): Promise<Commande[]> {
  const toutes: Commande[] = []
  for (let page = 1; page <= MAX_PAGES; page++) {
    const { member, totalItems } = await apiRequest(`${RESOURCE}${query(criteres, page)}`, CommandeCollectionSchema, {
      signal,
    })
    toutes.push(...member)
    if (member.length === 0 || toutes.length >= totalItems) {
      break
    }
  }
  return toutes
}

export function createCommande(input: CommandeInput): Promise<Commande> {
  return apiRequest(RESOURCE, CommandeSchema, { method: 'POST', body: toCommandePayload(input) })
}

export function updateCommande(id: number, input: Partial<CommandeInput>): Promise<Commande> {
  return apiRequest(`${RESOURCE}/${id}`, CommandeSchema, { method: 'PATCH', body: toCommandePayload(input) })
}

export async function deleteCommande(id: number): Promise<void> {
  await apiFetch(`${RESOURCE}/${id}`, { method: 'DELETE' })
}
