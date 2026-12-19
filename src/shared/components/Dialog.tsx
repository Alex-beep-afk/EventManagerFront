import { useId, useRef, type ReactNode } from 'react'
import { IconButton } from './IconButton.tsx'

const VARIANTS = {
  /** Formulaire centré. */
  modal: 'm-auto w-[min(720px,calc(100%-32px))] max-h-[calc(100dvh-32px)] rounded-2xl',
  /** Petite fenêtre centrée (confirmation). */
  small: 'm-auto w-[min(420px,calc(100%-32px))] max-h-[calc(100dvh-32px)] rounded-2xl',
  /** Tiroir plein hauteur à droite (détail). */
  drawer: 'my-0 mr-0 ml-auto h-dvh max-h-dvh w-full max-w-120 animate-slide-in rounded-none',
} as const

interface DialogProps {
  title: ReactNode
  subtitle?: ReactNode
  variant?: keyof typeof VARIANTS
  /** Boutons du pied (alignés à droite ; le premier peut pousser les autres avec `mr-auto`). */
  footer?: ReactNode
  onClose: () => void
  children: ReactNode
}

// Fonction stable (hors composant) : ouverture au montage, fermeture au démontage.
// Le parent contrôle l'ouverture en affichant ou non le composant.
function openAsModal(dialog: HTMLDialogElement | null) {
  if (dialog === null) {
    return
  }
  if (!dialog.open) {
    dialog.showModal()
  }
  return () => dialog.close()
}

/** Fenêtre modale native (`<dialog>`) : focus piégé, Échap et clic complet sur le fond ferment via `onClose`. */
export function Dialog({ title, subtitle, variant = 'modal', footer, onClose, children }: DialogProps) {
  const titleId = useId()
  const clicSurFond = useRef(false)

  return (
    <dialog
      ref={openAsModal}
      aria-labelledby={titleId}
      onCancel={(event) => {
        // Échap : React reste maître de l'état d'ouverture.
        event.preventDefault()
        onClose()
      }}
      onPointerDown={(event) => {
        // Un appui sur le fond (::backdrop) cible le <dialog> lui-même.
        clicSurFond.current = event.target === event.currentTarget
      }}
      onPointerUp={(event) => {
        clicSurFond.current &&= event.target === event.currentTarget
      }}
      onClick={(event) => {
        // Appui ET relâchement sur le fond : sélectionner du texte en débordant de la fenêtre ne la ferme pas.
        if (clicSurFond.current && event.target === event.currentTarget) {
          onClose()
        }
      }}
      className={`border-0 bg-surface p-0 text-ink shadow-card backdrop:bg-backdrop backdrop:backdrop-blur-[2px] open:flex open:flex-col ${VARIANTS[variant]}`}
    >
      <div className="flex items-start justify-between gap-4 border-b border-line px-6 py-4">
        <div className="min-w-0">
          <h2 id={titleId} className="text-[1.2rem] font-semibold">
            {title}
          </h2>
          {subtitle !== undefined && <div className="mt-1 text-muted">{subtitle}</div>}
        </div>
        <IconButton label="Fermer" onClick={onClose}>
          ✕
        </IconButton>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto px-6 py-5">{children}</div>
      {footer !== undefined && (
        <div className="flex flex-wrap justify-end gap-2.5 border-t border-line px-6 py-4">{footer}</div>
      )}
    </dialog>
  )
}
