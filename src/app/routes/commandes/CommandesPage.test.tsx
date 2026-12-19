import { screen, within } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { unEvenementApi, uneCollection, uneCommandeApi } from '../../../test/fixtures.ts'
import { apiUrl } from '../../../test/handlers.ts'
import { renderWithProviders } from '../../../test/renderWithProviders.tsx'
import { server } from '../../../test/server.ts'
import { sansInsecables } from '../../../test/texte.ts'
import { CommandesPage } from './CommandesPage.tsx'

const commandes = [
  uneCommandeApi({ id: 1, clientNom: 'Awa', statut: 'passee', deadline: '2026-06-10' }),
  uneCommandeApi({ id: 2, clientNom: 'Binta', statut: 'faite', montant: '20.00' }),
  uneCommandeApi({
    id: 3,
    clientNom: 'Chloé',
    canal: 'instagram',
    evenement: undefined,
    montant: '45.90',
    statut: 'envoyee',
    dateEnvoi: '2026-06-14',
    numeroSuivi: '6A12345678901',
  }),
]

function servir() {
  const requetes: URLSearchParams[] = []
  server.use(
    http.get(apiUrl('/api/commandes'), ({ request }) => {
      requetes.push(new URL(request.url).searchParams)
      return HttpResponse.json(uneCollection(commandes))
    }),
    http.get(apiUrl('/api/evenements'), () => HttpResponse.json(uneCollection([unEvenementApi({ id: 1 })]))),
  )
  return requetes
}

describe('CommandesPage', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(new Date('2026-06-15T10:00:00'))
  })
  afterEach(() => vi.useRealTimers())

  it('affiche les cartes, le résumé et les compteurs par statut', async () => {
    servir()
    renderWithProviders(<CommandesPage />, { route: '/commandes', path: '/commandes' })

    expect(await screen.findByRole('button', { name: 'Awa' })).toBeInTheDocument()
    expect(sansInsecables(screen.getByText(/3 commandes/).textContent)).toBe(
      '3 commandes · 1 en retard · 45,90 € de ventes en ligne · 20,00 € sur stand · 65,90 € au total',
    )
    expect(screen.getByRole('radio', { name: /Toutes/ }).closest('label')).toHaveTextContent('3')
    expect(screen.getByRole('radio', { name: /Faite/ }).closest('label')).toHaveTextContent('1')
    expect(screen.getByText(/En retard de 5 jours/)).toBeInTheDocument()
    expect(screen.getByText('6A12345678901')).toBeInTheDocument()
    const carteAwa = screen.getByRole('button', { name: 'Awa' }).closest('article')!
    expect(await within(carteAwa).findByRole('link', { name: 'Festival Afro' })).toHaveAttribute(
      'href',
      '/commandes?evenement=1',
    )
  })

  it('filtre par statut côté navigateur, sans nouvel appel filtré à l’API', async () => {
    const requetes = servir()
    const { user } = renderWithProviders(<CommandesPage />, { route: '/commandes', path: '/commandes' })
    await screen.findByRole('button', { name: 'Awa' })

    await user.click(screen.getByRole('radio', { name: /Faite/ }))

    expect(screen.queryByRole('button', { name: 'Awa' })).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Binta' })).toBeInTheDocument()
    expect(requetes.every((p) => !p.has('statut'))).toBe(true)
  })

  it('« Réinitialiser » vide la recherche, les listes et l’URL', async () => {
    servir()
    const { user, router } = renderWithProviders(<CommandesPage />, {
      route: '/commandes?client=Awa&canal=evenement',
      path: '/commandes',
    })
    expect(screen.getByLabelText('Destinataire')).toHaveValue('Awa')

    await user.click(screen.getByRole('button', { name: 'Réinitialiser' }))

    await vi.waitFor(() => expect(router.state.location.search).toBe(''))
    expect(screen.getByLabelText('Destinataire')).toHaveValue('')
    expect(screen.getByLabelText('Canal')).toHaveValue('')
  })

  it('passe une commande au statut suivant en un clic', async () => {
    servir()
    let corps: unknown
    server.use(
      http.patch(apiUrl('/api/commandes/2'), async ({ request }) => {
        corps = await request.json()
        return HttpResponse.json(uneCommandeApi({ id: 2, statut: 'envoyee', dateEnvoi: '2026-06-15' }))
      }),
    )
    const { user } = renderWithProviders(<CommandesPage />, { route: '/commandes', path: '/commandes' })
    const carte = (await screen.findByRole('button', { name: 'Binta' })).closest('article')!

    await user.click(within(carte).getByRole('button', { name: '→ Envoyée' }))

    await vi.waitFor(() => expect(corps).toEqual({ statut: 'envoyee', dateEnvoi: '2026-06-15' }))
  })

  it('ouvre le formulaire pré-rempli depuis le lien « + Ajouter » d’un événement', async () => {
    const requetes = servir()
    renderWithProviders(<CommandesPage />, { route: '/commandes?evenement=1&nouvelle=1', path: '/commandes' })

    expect(await screen.findByRole('heading', { name: 'Nouvelle commande' })).toBeInTheDocument()
    expect(await screen.findByLabelText('Événement *')).toHaveValue('/api/evenements/1')
    await vi.waitFor(() => expect(requetes.some((p) => p.get('evenement') === '/api/evenements/1')).toBe(true))
  })
})
