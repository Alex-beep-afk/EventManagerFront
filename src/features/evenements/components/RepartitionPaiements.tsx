import { formatCentimes } from '../../../shared/lib/format.ts'
import { montantEnCentimes, pourcentage } from '../../../shared/lib/montant.ts'

interface RepartitionPaiementsProps {
  paiementCb: string
  paiementEspeces: string
}

/** Barre de répartition CB / espèces + légende chiffrée. */
export function RepartitionPaiements({ paiementCb, paiementEspeces }: RepartitionPaiementsProps) {
  const cb = montantEnCentimes(paiementCb)
  const especes = montantEnCentimes(paiementEspeces)
  const partCb = pourcentage(cb, cb + especes)

  if (cb + especes === 0) {
    return <p className="text-xs text-muted">Aucune vente enregistrée</p>
  }

  return (
    <>
      <div
        role="img"
        aria-label={`CB ${partCb} %, espèces ${100 - partCb} %`}
        className="flex h-2 gap-0.5 overflow-hidden rounded-full bg-line"
      >
        {cb > 0 && <span className="h-full bg-cb" style={{ width: `${partCb}%` }} />}
        {especes > 0 && <span className="h-full bg-cash" style={{ width: `${100 - partCb}%` }} />}
      </div>
      <div className="flex flex-wrap justify-between gap-2 text-xs text-muted tabular-nums">
        <span className="inline-flex items-center gap-1.5">
          <i className="size-2 rounded-full bg-cb" />
          CB {formatCentimes(cb)}
        </span>
        <span className="inline-flex items-center gap-1.5">
          <i className="size-2 rounded-full bg-cash" />
          Espèces {formatCentimes(especes)}
        </span>
      </div>
    </>
  )
}
