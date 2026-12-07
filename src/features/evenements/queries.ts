import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  createEvenement,
  deleteEvenement,
  fetchEvenement,
  fetchEvenements,
  fetchTousEvenements,
  updateEvenement,
} from './api.ts'
import type { EvenementFiltres } from './filtres.ts'
import type { EvenementInput } from './schemas.ts'

/** Clés de cache centralisées : toute invalidation passe par elles. */
export const evenementKeys = {
  all: ['evenements'] as const,
  lists: () => [...evenementKeys.all, 'list'] as const,
  list: (filtres: EvenementFiltres, page: number) => [...evenementKeys.lists(), filtres, page] as const,
  termines: (filtres: EvenementFiltres) => [...evenementKeys.all, 'termines', filtres] as const,
  tous: () => [...evenementKeys.all, 'tous'] as const,
  detail: (id: number) => [...evenementKeys.all, 'detail', id] as const,
}

export function useEvenements(filtres: EvenementFiltres, page: number) {
  return useQuery({
    queryKey: evenementKeys.list(filtres, page),
    queryFn: ({ signal }) => fetchEvenements(filtres, page, signal),
    // Garde la page affichée pendant le chargement de la suivante (pas de clignotement).
    placeholderData: keepPreviousData,
  })
}

/**
 * Événements **terminés** correspondant aux filtres (toutes pages) : base des indicateurs.
 * Si le filtre de statut exclut « terminé », aucun appel n'est fait.
 */
export function useEvenementsTermines(filtres: EvenementFiltres) {
  const { ordre: _ordre, ...criteres } = filtres
  const exclus = criteres.statut !== undefined && criteres.statut !== 'termine'
  return useQuery({
    queryKey: evenementKeys.termines(criteres),
    queryFn: ({ signal }) => (exclus ? [] : fetchTousEvenements({ ...criteres, statut: 'termine' }, signal)),
    placeholderData: keepPreviousData,
  })
}

/** Tous les événements, du plus récent au plus ancien (listes de choix, ex. événement d'une commande). */
export function useTousEvenements() {
  return useQuery({
    queryKey: evenementKeys.tous(),
    queryFn: ({ signal }) => fetchTousEvenements({}, signal),
  })
}

export function useEvenement(id: number | null) {
  return useQuery({
    queryKey: evenementKeys.detail(id ?? 0),
    queryFn: ({ signal }) => fetchEvenement(id ?? 0, signal),
    enabled: id !== null,
  })
}

export function useCreateEvenement() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: createEvenement,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: evenementKeys.all }),
  })
}

// Modifier ou supprimer un événement impacte aussi les commandes de son stand
// (date répercutée, suppression en cascade) : tout le cache est invalidé.
// Cela évite à cette feature de connaître les clés de la feature commandes.

export function useUpdateEvenement() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, input }: { id: number; input: Partial<EvenementInput> }) => updateEvenement(id, input),
    onSuccess: () => queryClient.invalidateQueries(),
  })
}

export function useDeleteEvenement() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: deleteEvenement,
    onSuccess: (_resultat, id) => {
      // La fiche supprimée n'est pas rechargée : elle répondrait 404 (tiroir encore ouvert).
      const ficheSupprimee = JSON.stringify(evenementKeys.detail(id))
      return queryClient.invalidateQueries({ predicate: (query) => JSON.stringify(query.queryKey) !== ficheSupprimee })
    },
  })
}
