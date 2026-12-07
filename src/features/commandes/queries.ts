import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { createCommande, deleteCommande, fetchToutesCommandes, updateCommande, type CriteresCommandes } from './api.ts'
import { compterParEvenement, type CommandeInput } from './schemas.ts'

/** Clés de cache centralisées : toute invalidation passe par elles. */
export const commandeKeys = {
  all: ['commandes'] as const,
  toutes: (criteres: CriteresCommandes) => [...commandeKeys.all, 'toutes', criteres] as const,
}

/** Toutes les commandes correspondant aux critères (la page filtre ensuite le statut). */
export function useToutesCommandes(criteres: CriteresCommandes) {
  return useQuery({
    queryKey: commandeKeys.toutes(criteres),
    queryFn: ({ signal }) => fetchToutesCommandes(criteres, signal),
    // Garde la liste affichée pendant le rechargement (pas de clignotement en tapant un filtre).
    placeholderData: keepPreviousData,
  })
}

/** Nombre de commandes par IRI d'événement (`undefined` tant que non chargé ou en erreur). */
export function useNombreCommandesParEvenement() {
  return useQuery({
    queryKey: commandeKeys.toutes({}),
    queryFn: ({ signal }) => fetchToutesCommandes({}, signal),
    select: compterParEvenement,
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
