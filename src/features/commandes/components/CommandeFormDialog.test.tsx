import { screen } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { uneCommandeApi } from '../../../test/fixtures.ts'
import { apiUrl } from '../../../test/handlers.ts'
import { renderWithProviders } from '../../../test/renderWithProviders.tsx'
import { server } from '../../../test/server.ts'
import { CommandeSchema, type EvenementOption } from '../schemas.ts'
import { CommandeFormDialog } from './CommandeFormDialog.tsx'

const evenements: EvenementOption[] = [
  {
    iri: '/api/evenements/1',
    titre: 'Festival Afro',
    dateDebut: '2026-06-13',
    libelle: '13 juin 2026 · Festival Afro',
  },
]

function rendre(props: Partial<Parameters<typeof CommandeFormDialog>[0]> = {}) {
  const onClose = vi.fn()
  const rendu = renderWithProviders(
    <CommandeFormDialog commande={null} evenements={evenements} onClose={onClose} onDelete={vi.fn()} {...props} />,
  )
  return { ...rendu, onClose }
}

async function remplirClient(user: ReturnType<typeof renderWithProviders>['user']) {
  await user.type(screen.getByLabelText('Article *'), 'Robe wax')
  await user.type(screen.getByLabelText('Nom du client *'), 'Awa Diallo')
  await user.type(screen.getByLabelText('Téléphone *'), '06 12 34 56 78')
  await user.type(screen.getByLabelText('Adresse de livraison *'), '1 rue Test')
}

function capturerCreation() {
  const requete: { corps?: unknown } = {}
  server.use(
    http.post(apiUrl('/api/commandes'), async ({ request }) => {
      requete.corps = await request.json()
      return HttpResponse.json(uneCommandeApi({ id: 5 }), { status: 201 })
    }),
  )
  return requete
}

describe('CommandeFormDialog', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(new Date('2026-06-20T10:00:00'))
  })
  afterEach(() => vi.useRealTimers())

  it('adapte les champs au canal : événement sur un stand, date et montant obligatoire en ligne', async () => {
    const { user } = rendre()

    expect(screen.getByLabelText('Événement *')).toBeInTheDocument()
    expect(screen.queryByLabelText('Date de commande *')).not.toBeInTheDocument()
    expect(screen.getByText('Facultatif : déjà compté dans le CA de l’événement.')).toBeInTheDocument()

    await user.selectOptions(screen.getByLabelText('Canal *'), 'instagram')

    expect(screen.queryByLabelText('Événement *')).not.toBeInTheDocument()
    expect(screen.getByLabelText('Date de commande *')).toBeInTheDocument()
    expect(screen.getByLabelText('Montant (€) *')).toBeInTheDocument()
  })

  it('exige date et montant pour une commande en ligne, sans appeler l’API', async () => {
    const { user } = rendre({ valeurs: { canal: 'site' } })

    await remplirClient(user)
    await user.click(screen.getByRole('button', { name: 'Enregistrer' }))

    expect(screen.getByText('La date de commande est obligatoire pour une commande en ligne.')).toBeInTheDocument()
    expect(screen.getByText('Le montant est obligatoire pour une commande en ligne (0 si offert).')).toBeInTheDocument()
  })

  it('crée une commande de stand sans date de commande (celle de l’événement)', async () => {
    const requete = capturerCreation()
    const { user, onClose } = rendre({ valeurs: { canal: 'evenement', evenement: '/api/evenements/1' } })

    expect(screen.getByText('Date de commande : 13 juin 2026 (début de l’événement)')).toBeInTheDocument()
    await remplirClient(user)
    await user.click(screen.getByRole('button', { name: 'Enregistrer' }))

    await vi.waitFor(() => expect(onClose).toHaveBeenCalled())
    expect(requete.corps).toMatchObject({ canal: 'evenement', evenement: '/api/evenements/1', montant: null })
    expect(requete.corps).not.toHaveProperty('dateCommande')
    expect(requete.corps).toHaveProperty('numeroSuivi', null)
  })

  it('envoie le numéro de suivi saisi, sans les espaces autour', async () => {
    const requete = capturerCreation()
    const { user, onClose } = rendre({ valeurs: { canal: 'evenement', evenement: '/api/evenements/1' } })

    await remplirClient(user)
    await user.type(screen.getByLabelText('Numéro de suivi'), ' 6A12345678901 ')
    await user.click(screen.getByRole('button', { name: 'Enregistrer' }))

    await vi.waitFor(() => expect(onClose).toHaveBeenCalled())
    expect(requete.corps).toHaveProperty('numeroSuivi', '6A12345678901')
  })

  it('refuse une deadline antérieure au début de l’événement', async () => {
    const { user } = rendre({ valeurs: { canal: 'evenement', evenement: '/api/evenements/1' } })

    await remplirClient(user)
    await user.type(screen.getByLabelText('Deadline'), '2026-06-10')
    await user.click(screen.getByRole('button', { name: 'Enregistrer' }))

    expect(
      screen.getByText('La deadline ne peut pas précéder la date de commande (début de l’événement).'),
    ).toBeInTheDocument()
  })

  it('propose la date du jour comme date d’envoi au passage à « Envoyée »', async () => {
    const { user } = rendre()

    await user.selectOptions(screen.getByLabelText('Statut *'), 'envoyee')

    expect(screen.getByLabelText('Date d’envoi')).toHaveValue('2026-06-20')
  })

  it('ouvre une commande existante avec ses valeurs et les erreurs transmises', () => {
    const commande = CommandeSchema.parse(uneCommandeApi({ canal: 'site', evenement: undefined, montant: '45.90' }))

    rendre({ commande, valeurs: { statut: 'envoyee' }, erreursInitiales: { dateEnvoi: ['Date d’envoi requise.'] } })

    expect(screen.getByRole('heading', { name: 'Modifier la commande' })).toBeInTheDocument()
    expect(screen.getByLabelText('Date de commande *')).toHaveValue('2026-06-13')
    expect(screen.getByLabelText('Statut *')).toHaveValue('envoyee')
    expect(screen.getByText('Date d’envoi requise.')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Supprimer' })).toBeInTheDocument()
  })

  it('Entrée passe au champ suivant sans enregistrer, Ctrl+Entrée enregistre', async () => {
    const { user } = rendre()

    await user.type(screen.getByLabelText('Article *'), 'Texte{Enter}')
    expect(screen.getByLabelText('Montant (€)')).toHaveFocus()
    expect(screen.queryByText('Champ obligatoire.')).not.toBeInTheDocument()

    // Formulaire incomplet : la validation se déclenche.
    await user.keyboard('{Control>}{Enter}{/Control}')
    expect(screen.getAllByText('Champ obligatoire.').length).toBeGreaterThan(0)
  })
})
