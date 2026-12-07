import type { ReactNode } from 'react'
import { Button } from './Button.tsx'
import { Dialog } from './Dialog.tsx'

interface ConfirmDialogProps {
  title: string
  message: ReactNode
  confirmLabel?: string
  /** Action en cours : le bouton est désactivé, la fenêtre reste ouverte jusqu'au résultat. */
  pending: boolean
  onConfirm: () => void
  onClose: () => void
}

export function ConfirmDialog({
  title,
  message,
  confirmLabel = 'Supprimer',
  pending,
  onConfirm,
  onClose,
}: ConfirmDialogProps) {
  return (
    <Dialog
      variant="small"
      title={title}
      onClose={onClose}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Annuler
          </Button>
          <Button variant="danger" onClick={onConfirm} disabled={pending}>
            {pending ? 'Suppression…' : confirmLabel}
          </Button>
        </>
      }
    >
      <p className="text-muted">{message}</p>
    </Dialog>
  )
}
