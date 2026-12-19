import { screen, within } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { describe, expect, it, vi } from 'vitest'
import { unEvenementApi, uneCollection } from '../../../test/fixtures.ts'
import { apiUrl } from '../../../test/handlers.ts'
import { renderWithProviders } from '../../../test/renderWithProviders.tsx'
import { server } from '../../../test/server.ts'
import { sansInsecables } from '../../../test/texte.ts'
import { EvenementDetailPage } from './EvenementDetailPage.tsx'
import { EvenementsPage } from './EvenementsPage.tsx'

const termine = unEvenementApi({ id: 1, titre: 'Festival Afro' })
const prevu = unEvenementApi({
  id: 2,
  titre: 'Marché de Noël',
  statut: 'prevu',
  dateDebut: '2026-12-12',
  dateFin: '2026-12-12',
})

describe('EvenementsPage', () => {
  it('affiche les cartes, les indicateurs des terminés et la comparaison annuelle', async () => {
    const requetes: URLSearchParams[] = []
    server.use(
      http.get(apiUrl('/api/evenements'), ({ request }) => {
        const params = new URL(request.url).searchParams
        requetes.push(params)
        return HttpResponse.json(uneCollection(params.get('statut') === 'termine' ? [termine] : [termine, prevu]))
      }),
      http.get(apiUrl('/api/commandes'), () =>
        HttpResponse.json(
          uneCollection([
            { ...commandeStand, id: 1 },
            { ...commandeStand, id: 2 },
          ]),
        ),
      ),
    )

    renderWithProviders(<EvenementsPage />, { route: '/evenements?ville=Lyon', path: '/evenements' })

    // Cartes
    expect(await screen.findByRole('button', { name: 'Festival Afro' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Marché de Noël' })).toBeInTheDocument()

    // Indicateurs : uniquement l'événement terminé
    const kpis = screen.getByRole('region', { name: 'Indicateurs' })
    expect(sansInsecables(within(kpis).getByText('Marge').nextSibling?.textContent)).toBe('594,50 €')
    expect(within(kpis).getByText('CB 76 % · Espèces 24 %')).toBeInTheDocument()

    // Comparaison annuelle
    expect(await screen.findByRole('cell', { name: '2026' })).toBeInTheDocument()

    // Lien commandes de la carte terminée (2 commandes de stand)
    expect(await screen.findByRole('link', { name: /2 commandes passées/ })).toHaveAttribute(
      'href',
      '/commandes?evenement=1',
    )

    // Le filtre de l'URL est transmis à l'API, avec tri par défaut
    expect(requetes.every((p) => p.get('ville') === 'Lyon' && p.get('order[dateDebut]') === 'desc')).toBe(true)
  })

  it('n’appelle pas l’API des statistiques quand le filtre exclut les terminés', async () => {
    const statuts: (string | null)[] = []
    server.use(
      http.get(apiUrl('/api/evenements'), ({ request }) => {
        statuts.push(new URL(request.url).searchParams.get('statut'))
        return HttpResponse.json(uneCollection([prevu]))
      }),
    )

    renderWithProviders(<EvenementsPage />, { route: '/evenements?statut=prevu', path: '/evenements' })

    expect(await screen.findByText('Aucun événement terminé pour ces filtres.')).toBeInTheDocument()
    expect(statuts).toEqual(['prevu'])
  })

  it('« Réinitialiser » vide les champs et l’URL, sans réappliquer une saisie en attente', async () => {
    server.use(http.get(apiUrl('/api/evenements'), () => HttpResponse.json(uneCollection([termine]))))
    const { user, router } = renderWithProviders(<EvenementsPage />, {
      route: '/evenements?titre=Festival&statut=termine&apres=2026-01-01&tri=dateDebut:asc',
      path: '/evenements',
    })
    expect(screen.getByLabelText('Titre')).toHaveValue('Festival')
    expect(screen.getByLabelText('Statut')).toHaveValue('termine')
    expect(screen.getByLabelText('Début après le')).toHaveValue('2026-01-01')
    expect(screen.getByLabelText('Trier par')).toHaveValue('dateDebut:asc')

    await user.type(screen.getByLabelText('Ville'), 'Lyon')
    await user.click(screen.getByRole('button', { name: 'Réinitialiser' }))
    // Au-delà du délai de saisie (300 ms).
    await new Promise((resolve) => setTimeout(resolve, 400))

    expect(router.state.location.search).toBe('')
    expect(screen.getByLabelText('Titre')).toHaveValue('')
    expect(screen.getByLabelText('Ville')).toHaveValue('')
    expect(screen.getByLabelText('Statut')).toHaveValue('')
    expect(screen.getByLabelText('Début après le')).toHaveValue('')
    expect(screen.getByLabelText('Trier par')).toHaveValue('dateDebut:desc')
  })

  describe('modification depuis le tiroir', () => {
    async function ouvrirFormulaire() {
      server.use(
        http.get(apiUrl('/api/evenements'), () => HttpResponse.json(uneCollection([termine]))),
        http.get(apiUrl('/api/evenements/1'), () => HttpResponse.json(termine)),
        http.patch(apiUrl('/api/evenements/1'), () => HttpResponse.json(termine)),
      )
      const rendu = renderWithProviders(<></>, {
        route: '/evenements/1?ville=Lyon',
        routes: [
          {
            path: '/evenements',
            element: <EvenementsPage />,
            children: [{ path: ':id', element: <EvenementDetailPage /> }],
          },
        ],
      })
      await rendu.user.click(await screen.findByRole('button', { name: 'Modifier' }))
      return rendu
    }

    it('ferme aussi le tiroir après l’enregistrement, en gardant les filtres', async () => {
      const { user, router } = await ouvrirFormulaire()

      await user.click(screen.getByRole('button', { name: 'Enregistrer' }))

      await vi.waitFor(() => expect(router.state.location.pathname).toBe('/evenements'))
      expect(router.state.location.search).toBe('?ville=Lyon')
      await vi.waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    })

    it('garde le tiroir ouvert si la modification est annulée', async () => {
      const { user, router } = await ouvrirFormulaire()

      await user.click(screen.getByRole('button', { name: 'Annuler' }))

      expect(router.state.location.pathname).toBe('/evenements/1')
      expect(screen.getByRole('button', { name: 'Modifier' })).toBeInTheDocument()
    })
  })
})

const commandeStand = {
  '@id': '/api/commandes/1',
  canal: 'evenement',
  evenement: '/api/evenements/1',
  dateCommande: '2026-06-13',
  statut: 'passee',
  clientNom: 'Client',
  article: 'Robe',
  adresse: '1 rue Test',
  telephone: '06 12 34 56 78',
  createdAt: '2026-11-29T13:29:38+01:00',
  updatedAt: '2026-11-29T13:29:38+01:00',
}
