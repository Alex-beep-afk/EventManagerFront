import { apiFetch, apiRequest, toSearchParams } from '../../shared/lib/apiClient.ts'
import type { Collection } from '../../shared/types/api.ts'
import {
  CommandeCollectionSchema,
  CommandeSchema,
  type CanalCommande,
  type Commande,
  type CommandeInput,
  type StatutCommande,
  toCommandePayload,
} from './schemas.ts'

/** Filtres exposés par l'API (`QueryParameter` côté back). */
export interface CommandeFiltres {
  page?: number
  clientNom?: string
  statut?: StatutCommande
  canal?: CanalCommande
  /** IRI de l'événement, ex. `/api/evenements/1`. */
  evenement?: string
}

const RESOURCE = '/api/commandes'

export function fetchCommandes(filtres: CommandeFiltres, signal?: AbortSignal): Promise<Collection<Commande>> {
  const query = toSearchParams({
    page: filtres.page,
    clientNom: filtres.clientNom,
    statut: filtres.statut,
    canal: filtres.canal,
    evenement: filtres.evenement,
  })
  return apiRequest(`${RESOURCE}${query}`, CommandeCollectionSchema, { signal })
}

const MAX_PAR_PAGE = 100
const MAX_PAGES = 50

/** Toutes les commandes (toutes pages), pour les comptages. */
export async function fetchToutesCommandes(signal?: AbortSignal): Promise<Commande[]> {
  const toutes: Commande[] = []
  for (let page = 1; page <= MAX_PAGES; page++) {
    const { member, totalItems } = await apiRequest(
      `${RESOURCE}${toSearchParams({ page, itemsPerPage: MAX_PAR_PAGE })}`,
      CommandeCollectionSchema,
      { signal },
    )
    toutes.push(...member)
    if (member.length === 0 || toutes.length >= totalItems) {
      break
    }
  }
  return toutes
}

export function fetchCommande(id: number, signal?: AbortSignal): Promise<Commande> {
  return apiRequest(`${RESOURCE}/${id}`, CommandeSchema, { signal })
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
