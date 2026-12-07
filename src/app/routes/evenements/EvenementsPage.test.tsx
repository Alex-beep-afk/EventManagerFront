import { screen, within } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { describe, expect, it } from 'vitest'
import { unEvenementApi, uneCollection } from '../../../test/fixtures.ts'
import { apiUrl } from '../../../test/handlers.ts'
import { renderWithProviders } from '../../../test/renderWithProviders.tsx'
import { server } from '../../../test/server.ts'
import { sansInsecables } from '../../../test/texte.ts'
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
