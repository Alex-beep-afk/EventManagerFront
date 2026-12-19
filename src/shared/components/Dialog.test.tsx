import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { Dialog } from './Dialog.tsx'

function rendre() {
  const onClose = vi.fn()
  render(
    <Dialog title="Fenêtre" onClose={onClose}>
      <input aria-label="Champ" defaultValue="texte" />
    </Dialog>,
  )
  // Un clic sur le fond (::backdrop) cible le <dialog> lui-même.
  return { onClose, user: userEvent.setup(), fond: screen.getByRole('dialog'), champ: screen.getByLabelText('Champ') }
}

describe('Dialog', () => {
  it('se ferme par un clic complet sur le fond', async () => {
    const { onClose, user, fond } = rendre()

    await user.click(fond)

    expect(onClose).toHaveBeenCalledOnce()
  })

  it('reste ouverte quand une sélection de texte se termine sur le fond', async () => {
    const { onClose, user, fond, champ } = rendre()

    await user.pointer([
      { keys: '[MouseLeft>]', target: champ },
      { target: fond },
      { keys: '[/MouseLeft]', target: fond },
    ])

    expect(onClose).not.toHaveBeenCalled()
  })

  it('reste ouverte quand un clic commencé sur le fond se termine dans la fenêtre', async () => {
    const { onClose, user, fond } = rendre()
    const titre = screen.getByRole('heading', { name: 'Fenêtre' })

    await user.pointer([
      { keys: '[MouseLeft>]', target: fond },
      { target: titre },
      { keys: '[/MouseLeft]', target: titre },
    ])

    expect(onClose).not.toHaveBeenCalled()
  })
})
