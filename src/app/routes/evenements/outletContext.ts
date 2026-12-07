import { useOutletContext } from 'react-router'
import type { Evenement } from '../../../features/evenements/schemas.ts'

/** Actions offertes par la page Événements à sa route enfant (tiroir de détail). */
export interface EvenementsOutletContext {
  onEdit: (evenement: Evenement) => void
  onDelete: (evenement: Evenement) => void
  /** Ferme le tiroir en conservant filtres et pagination. */
  onCloseDetail: () => void
}

export function useEvenementsOutletContext(): EvenementsOutletContext {
  return useOutletContext<EvenementsOutletContext>()
}
