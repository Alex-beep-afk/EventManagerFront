import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  createCommande,
  deleteCommande,
  fetchCommande,
  fetchCommandes,
  fetchToutesCommandes,
  updateCommande,
  type CommandeFiltres,
} from './api.ts'
import { compterParEvenement, type CommandeInput } from './schemas.ts'

/** Clés de cache centralisées : toute invalidation passe par elles. */
export const commandeKeys = {
  all: ['commandes'] as const,
  lists: () => [...commandeKeys.all, 'list'] as const,
  list: (filtres: CommandeFiltres) => [...commandeKeys.lists(), filtres] as const,
  toutes: () => [...commandeKeys.all, 'toutes'] as const,
  detail: (id: number) => [...commandeKeys.all, 'detail', id] as const,
}

/** Nombre de commandes par IRI d'événement (`undefined` tant que non chargé ou en erreur). */
export function useNombreCommandesParEvenement() {
  return useQuery({
    queryKey: commandeKeys.toutes(),
    queryFn: ({ signal }) => fetchToutesCommandes(signal),
    select: compterParEvenement,
  })
}

export function useCommandes(filtres: CommandeFiltres = {}) {
  return useQuery({
    queryKey: commandeKeys.list(filtres),
    queryFn: ({ signal }) => fetchCommandes(filtres, signal),
    placeholderData: keepPreviousData,
  })
}

export function useCommande(id: number) {
  return useQuery({
    queryKey: commandeKeys.detail(id),
    queryFn: ({ signal }) => fetchCommande(id, signal),
  })
}

export function useCreateCommande() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: createCommande,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: commandeKeys.all }),
  })
}

export function useUpdateCommande() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, input }: { id: number; input: Partial<CommandeInput> }) => updateCommande(id, input),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: commandeKeys.all }),
  })
}

export function useDeleteCommande() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: deleteCommande,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: commandeKeys.all }),
  })
}
