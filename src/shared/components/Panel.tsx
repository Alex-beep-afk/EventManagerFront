import type { ReactNode } from 'react'

interface PanelProps {
  title: string
  /** Texte secondaire sous le titre (ex. résumé de la liste). */
  subtitle?: ReactNode
  /** Actions alignées à droite de l'en-tête (ex. bouton « + Nouveau »). */
  actions?: ReactNode
  children: ReactNode
}

/** Bloc carte de la maquette : en-tête (titre souligné d'or + actions) puis contenu. */
export function Panel({ title, subtitle, actions, children }: PanelProps) {
  return (
    <section className="mb-6 overflow-hidden rounded-xl border border-line bg-surface shadow-card">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-line px-5 py-4">
        <div>
          <h2 className="text-[1.2rem] font-semibold after:mt-1.5 after:block after:h-[3px] after:w-7 after:rounded-xs after:bg-primary">
            {title}
          </h2>
          {subtitle !== undefined && <p className="mt-1.5 text-[0.82rem] text-muted">{subtitle}</p>}
        </div>
        {actions}
      </div>
      {children}
    </section>
  )
}
