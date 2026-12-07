import { useParams } from 'react-router'
import { z } from 'zod'
import { EvenementDetail } from '../../../features/evenements/components/EvenementDetail.tsx'
import { StatutBadge } from '../../../features/evenements/components/StatutBadge.tsx'
import { useEvenement } from '../../../features/evenements/queries.ts'
import { Button } from '../../../shared/components/Button.tsx'
import { Dialog } from '../../../shared/components/Dialog.tsx'
import { Loader } from '../../../shared/components/Loader.tsx'
import { getErrorMessage } from '../../../shared/lib/apiErrors.ts'
import { useEvenementsOutletContext } from './outletContext.ts'

const ParamsSchema = z.object({ id: z.coerce.number().int().positive() })

/** Tiroir de détail, affiché par-dessus la liste (route enfant de /evenements). */
export function EvenementDetailPage() {
  const params = ParamsSchema.safeParse(useParams())
  const id = params.success ? params.data.id : null
  const { data: evenement, error, isPending } = useEvenement(id)
  const { onEdit, onDelete, onCloseDetail } = useEvenementsOutletContext()

  if (evenement === undefined) {
    const message = id === null ? 'Événement introuvable.' : error ? getErrorMessage(error) : null
    return (
      <Dialog variant="drawer" title={message === null ? 'Chargement…' : 'Événement'} onClose={onCloseDetail}>
        {message === null && isPending ? <Loader /> : <p className="text-danger">{message}</p>}
      </Dialog>
    )
  }

  return (
    <Dialog
      variant="drawer"
      title={evenement.titre}
      subtitle={
        <span className="inline-flex items-center gap-2">
          <StatutBadge statut={evenement.statut} /> · {evenement.ville}
        </span>
      }
      onClose={onCloseDetail}
      footer={
        <>
          <span className="mr-auto">
            <Button variant="danger-ghost" onClick={() => onDelete(evenement)}>
              Supprimer
            </Button>
          </span>
          <Button onClick={() => onEdit(evenement)}>Modifier</Button>
        </>
      }
    >
      <title>{`${evenement.titre} · AfroDreamz`}</title>
      <EvenementDetail evenement={evenement} />
    </Dialog>
  )
}
