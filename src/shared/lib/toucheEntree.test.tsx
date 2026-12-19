import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { gererToucheEntree } from './toucheEntree.ts'

function rendre({ enCours = false } = {}) {
  const onSubmit = vi.fn((event: { preventDefault: () => void }) => event.preventDefault())
  render(
    <>
      <form id="f" onSubmit={onSubmit} onKeyDown={gererToucheEntree}>
        <input aria-label="Nom" />
        <fieldset>
          <input aria-label="Montant" defaultValue="0.00" />
          <input aria-label="Date" type="date" />
          <textarea aria-label="Note" />
          <input aria-label="Dernier" />
        </fieldset>
      </form>
      <button type="button">Annuler</button>
      <button type="submit" form="f" disabled={enCours}>
        Enregistrer
      </button>
    </>,
  )
  return { onSubmit, user: userEvent.setup() }
}

describe('gererToucheEntree', () => {
  it('passe au champ suivant, contenu sélectionné, sans enregistrer', async () => {
    const { onSubmit, user } = rendre()

    await user.type(screen.getByLabelText('Nom'), 'Awa{Enter}')
    expect(screen.getByLabelText('Montant')).toHaveFocus()
    await user.keyboard('15')

    expect(screen.getByLabelText('Montant')).toHaveValue('15')
    expect(onSubmit).not.toHaveBeenCalled()
  })

  it('va du dernier champ au bouton, où Entrée enregistre', async () => {
    const { onSubmit, user } = rendre()

    await user.type(screen.getByLabelText('Dernier'), '{Enter}')
    expect(screen.getByRole('button', { name: 'Enregistrer' })).toHaveFocus()
    expect(onSubmit).not.toHaveBeenCalled()

    await user.keyboard('{Enter}')
    expect(onSubmit).toHaveBeenCalledOnce()
  })

  it('garde le focus sur une date et le retour à la ligne dans une zone de texte', async () => {
    const { onSubmit, user } = rendre()

    await user.type(screen.getByLabelText('Date'), '{Enter}')
    expect(screen.getByLabelText('Date')).toHaveFocus()
    await user.type(screen.getByLabelText('Note'), 'a{Enter}b')

    expect(screen.getByLabelText('Note')).toHaveValue('a\nb')
    expect(onSubmit).not.toHaveBeenCalled()
  })

  it('enregistre avec Ctrl+Entrée depuis n’importe quel champ', async () => {
    const { onSubmit, user } = rendre()
    await user.type(screen.getByLabelText('Note'), '{Control>}{Enter}{/Control}')
    expect(onSubmit).toHaveBeenCalledOnce()
  })

  it('ignore Ctrl+Entrée pendant un enregistrement', async () => {
    const { onSubmit, user } = rendre({ enCours: true })
    await user.type(screen.getByLabelText('Nom'), '{Control>}{Enter}{/Control}')
    expect(onSubmit).not.toHaveBeenCalled()
  })
})
