import { Badge, type TonBadge } from '../../../shared/components/Badge.tsx'
import { LIBELLES_STATUT_EVENEMENT, type StatutEvenement } from '../schemas.ts'

const TON_PAR_STATUT: Record<StatutEvenement, TonBadge> = {
  prevu: 'or',
  termine: 'succes',
  annule: 'neutre',
}

export function StatutBadge({ statut }: { statut: StatutEvenement }) {
  return <Badge ton={TON_PAR_STATUT[statut]}>{LIBELLES_STATUT_EVENEMENT[statut]}</Badge>
}
