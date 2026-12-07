import type { ReactNode } from 'react'
import { formatCentimes } from '../../../shared/lib/format.ts'
import { pourcentage } from '../../../shared/lib/montant.ts'
import { margeMoyenne, type Totaux } from '../rentabilite.ts'

function Kpi({
  label,
  value,
  sub,
  accent = false,
}: {
  label: string
  value: string
  sub?: ReactNode
  accent?: boolean
}) {
  return (
    <article
      className={`flex min-w-0 flex-col gap-1 rounded-xl border px-5 py-4 shadow-card ${accent ? 'border-primary-border bg-primary-soft' : 'border-line bg-surface'}`}
    >
      <span className={`text-[0.8rem] font-medium ${accent ? 'text-primary-ink' : 'text-muted'}`}>{label}</span>
      <span className="font-display text-xl font-bold wrap-anywhere tabular-nums sm:text-2xl">{value}</span>
      {sub !== undefined && <span className="text-[0.8rem] text-muted">{sub}</span>}
    </article>
  )
}

/** Indicateurs des événements terminés : nombre, CA (répartition CB / espèces), coûts, marge. */
export function EvenementKpis({ totaux }: { totaux: Totaux }) {
  const partCb = pourcentage(totaux.paiementsCb, totaux.chiffreAffaires)
  const moyenne = margeMoyenne(totaux)

  return (
    <section aria-label="Indicateurs" className="grid grid-cols-2 gap-4 lg:grid-cols-4">
      <Kpi label="Événements" value={String(totaux.nombre)} />
      <Kpi
        label="Chiffre d’affaires"
        value={formatCentimes(totaux.chiffreAffaires)}
        sub={totaux.chiffreAffaires > 0 ? `CB ${partCb} % · Espèces ${100 - partCb} %` : undefined}
      />
      <Kpi label="Coûts totaux" value={formatCentimes(totaux.couts)} />
      <Kpi
        label="Marge"
        value={formatCentimes(totaux.marge)}
        sub={moyenne !== null ? `${formatCentimes(moyenne)} en moyenne` : undefined}
        accent
      />
    </section>
  )
}
