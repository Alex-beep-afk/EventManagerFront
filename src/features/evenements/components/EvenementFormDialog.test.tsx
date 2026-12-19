import { screen } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { unEvenementApi } from '../../../test/fixtures.ts'
import { apiUrl } from '../../../test/handlers.ts'
import { renderWithProviders } from '../../../test/renderWithProviders.tsx'
import { server } from '../../../test/server.ts'
import { sansInsecables } from '../../../test/texte.ts'
import { EvenementSchema } from '../schemas.ts'
import { EvenementFormDialog } from './EvenementFormDialog.tsx'

async function remplirChampsObligatoires(user: ReturnType<typeof renderWithProviders>['user']) {
  await user.type(screen.getByLabelText('Titre *'), 'Marché de Noël')
  await user.type(screen.getByLabelText('Date de début *'), '2026-12-12')
  await user.type(screen.getByLabelText('Date de fin *'), '2026-12-13')
  await user.type(screen.getByLabelText('Lieu *'), 'Place Bellecour')
  await user.type(screen.getByLabelText('Ville *'), 'Lyon')
  await user.type(screen.getByLabelText('Nom *'), 'Mairie')
}

describe('EvenementFormDialog', () => {
  // Date du jour fixe : les dates saisies (décembre 2026) restent futures, « Prévu » reste valide.
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(new Date('2026-12-01T10:00:00'))
  })
  afterEach(() => vi.useRealTimers())

  it('valide la saisie sans appeler l’API', async () => {
    const { user } = renderWithProviders(<EvenementFormDialog evenement={null} onClose={vi.fn()} />)

    await user.click(screen.getByRole('button', { name: 'Enregistrer' }))

    expect(screen.getAllByText('Champ obligatoire.').length).toBeGreaterThanOrEqual(4)
    expect(screen.getByLabelText('Titre *')).toHaveAttribute('aria-invalid', 'true')
    expect(screen.getByLabelText('Titre *')).toHaveFocus()
  })

  it('met à jour l’aperçu du CA et de la marge pendant la saisie', async () => {
    const { user } = renderWithProviders(<EvenementFormDialog evenement={null} onClose={vi.fn()} />)

    await user.clear(screen.getByLabelText('Paiements CB *'))
    await user.type(screen.getByLabelText('Paiements CB *'), '100,50')
    await user.clear(screen.getByLabelText('Prix de l’emplacement *'))
    await user.type(screen.getByLabelText('Prix de l’emplacement *'), '150')

    expect(sansInsecables(screen.getByText('Chiffre d’affaires (CB + espèces)').nextSibling?.textContent ?? null)).toBe(
      '100,50 €',
    )
    expect(sansInsecables(screen.getByText('Marge estimée').nextSibling?.textContent ?? null)).toBe('-49,50 €')
  })

  it('crée l’événement (montants normalisés, champs vides → null) puis ferme', async () => {
    let corps: unknown
    server.use(
      http.post(apiUrl('/api/evenements'), async ({ request }) => {
        corps = await request.json()
        return HttpResponse.json(unEvenementApi({ id: 9 }), { status: 201 })
      }),
    )
    const onClose = vi.fn()
    const { user } = renderWithProviders(<EvenementFormDialog evenement={null} onClose={onClose} />)

    await remplirChampsObligatoires(user)
    await user.clear(screen.getByLabelText('Paiements espèces *'))
    await user.type(screen.getByLabelText('Paiements espèces *'), '1 234,5')
    await user.click(screen.getByRole('button', { name: 'Enregistrer' }))

    await vi.waitFor(() => expect(onClose).toHaveBeenCalled())
    expect(corps).toMatchObject({
      titre: 'Marché de Noël',
      paiementEspeces: '1234.5',
      description: null,
      organisateurContact: null,
      heureDebut: null,
      heureFin: null,
      statut: 'prevu',
    })
  })

  it('affiche les erreurs 422 de l’API sous les champs concernés', async () => {
    server.use(
      http.post(apiUrl('/api/evenements'), () =>
        HttpResponse.json(
          { status: 422, violations: [{ propertyPath: 'ville', message: 'Ville inconnue.', code: null }] },
          { status: 422 },
        ),
      ),
    )
    const onClose = vi.fn()
    const { user } = renderWithProviders(<EvenementFormDialog evenement={null} onClose={onClose} />)

    await remplirChampsObligatoires(user)
    await user.click(screen.getByRole('button', { name: 'Enregistrer' }))

    expect(await screen.findByText('Ville inconnue.')).toBeInTheDocument()
    expect(screen.getByLabelText('Ville *')).toHaveValue('Lyon')
    expect(onClose).not.toHaveBeenCalled()
  })

  it('recopie la date de début en date de fin pour un événement d’une seule journée', async () => {
    let corps: unknown
    server.use(
      http.post(apiUrl('/api/evenements'), async ({ request }) => {
        corps = await request.json()
        return HttpResponse.json(unEvenementApi({ id: 10 }), { status: 201 })
      }),
    )
    const onClose = vi.fn()
    const { user } = renderWithProviders(<EvenementFormDialog evenement={null} onClose={onClose} />)

    await user.click(screen.getByRole('checkbox', { name: 'Événement sur une seule journée' }))
    expect(screen.queryByLabelText('Date de fin *')).not.toBeInTheDocument()

    await user.type(screen.getByLabelText('Titre *'), 'Brocante')
    await user.type(screen.getByLabelText('Date *'), '2026-12-20')
    await user.type(screen.getByLabelText('Heure de début'), '09:30')
    await user.type(screen.getByLabelText('Heure de fin'), '18:00')
    await user.type(screen.getByLabelText('Lieu *'), 'Place')
    await user.type(screen.getByLabelText('Ville *'), 'Lyon')
    await user.type(screen.getByLabelText('Nom *'), 'Mairie')
    await user.click(screen.getByRole('button', { name: 'Enregistrer' }))

    await vi.waitFor(() => expect(onClose).toHaveBeenCalled())
    expect(corps).toMatchObject({
      dateDebut: '2026-12-20',
      dateFin: '2026-12-20',
      heureDebut: '09:30',
      heureFin: '18:00',
    })
  })

  it('précoche la case en modification d’un événement d’une seule journée', () => {
    const evenement = EvenementSchema.parse(unEvenementApi({ dateDebut: '2026-12-20', dateFin: '2026-12-20' }))
    renderWithProviders(<EvenementFormDialog evenement={evenement} onClose={vi.fn()} />)

    expect(screen.getByRole('checkbox', { name: 'Événement sur une seule journée' })).toBeChecked()
    expect(screen.getByLabelText('Date *')).toHaveValue('2026-12-20')
  })

  it('Entrée passe au champ suivant sans enregistrer, Ctrl+Entrée enregistre', async () => {
    const { user } = renderWithProviders(<EvenementFormDialog evenement={null} onClose={vi.fn()} />)

    await user.type(screen.getByLabelText('Lieu *'), 'Texte{Enter}')
    expect(screen.getByLabelText('Ville *')).toHaveFocus()
    expect(screen.queryByText('Champ obligatoire.')).not.toBeInTheDocument()

    // Formulaire incomplet : la validation se déclenche.
    await user.keyboard('{Control>}{Enter}{/Control}')
    expect(screen.getAllByText('Champ obligatoire.').length).toBeGreaterThan(0)
  })
})
