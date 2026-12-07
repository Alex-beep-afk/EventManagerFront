import { Badge, type TonBadge } from '../../../shared/components/Badge.tsx'
import { LIBELLES_STATUT_COMMANDE, type StatutCommande } from '../schemas.ts'

const TON_PAR_STATUT: Record<StatutCommande, TonBadge> = {
  passee: 'or',
  faite: 'info',
  envoyee: 'violet',
  recue: 'succes',
}

export function StatutCommandeBadge({ statut }: { statut: StatutCommande }) {
  return <Badge ton={TON_PAR_STATUT[statut]}>{LIBELLES_STATUT_COMMANDE[statut]}</Badge>
}
