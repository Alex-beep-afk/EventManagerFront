import { describe, expect, it } from 'vitest'
import { CommandeInputSchema, compterParEvenement, erreursDatesStand, toCommandePayload } from './schemas.ts'

const saisieStand = {
  canal: 'evenement',
  evenement: '/api/evenements/1',
  dateCommande: '',
  statut: 'passee',
  clientNom: 'Client',
  article: 'Robe',
  adresse: '1 rue Test',
  telephone: '06 12 34 56 78',
  email: '',
  description: '',
  montant: '',
  dateEnvoi: '',
  deadline: '',
}

describe('toCommandePayload', () => {
  it('omet dateCommande pour une commande de stand (l’API refuse null)', () => {
    const payload = toCommandePayload(CommandeInputSchema.parse(saisieStand))

    expect(payload).not.toHaveProperty('dateCommande')
    // Les autres champs vides restent à null : l'API les accepte.
    expect(payload).toMatchObject({ email: null, montant: null })
  })

  it('conserve dateCommande pour une commande en ligne', () => {
    const payload = toCommandePayload(
      CommandeInputSchema.parse({
        ...saisieStand,
        canal: 'site',
        evenement: '',
        dateCommande: '2026-08-01',
        montant: '10',
      }),
    )

    expect(payload).toHaveProperty('dateCommande', '2026-08-01')
  })
})

describe('compterParEvenement', () => {
  it('compte les commandes de stand par événement et ignore les commandes en ligne', () => {
    const compteurs = compterParEvenement([
      { evenement: '/api/evenements/1' },
      { evenement: '/api/evenements/2' },
      { evenement: '/api/evenements/1' },
      { evenement: null },
    ])

    expect(Object.fromEntries(compteurs)).toEqual({ '/api/evenements/1': 2, '/api/evenements/2': 1 })
  })
})

describe('erreursDatesStand', () => {
  const stand = { canal: 'evenement', dateEnvoi: null, deadline: null } as const

  it('refuse un envoi ou une deadline avant le début de l’événement', () => {
    const erreurs = erreursDatesStand({ ...stand, dateEnvoi: '2026-06-10', deadline: '2026-06-12' }, '2026-06-13')
    expect(Object.keys(erreurs)).toEqual(['dateEnvoi', 'deadline'])
  })

  it('accepte des dates le jour même ou après, et ignore les commandes en ligne', () => {
    expect(erreursDatesStand({ ...stand, dateEnvoi: '2026-06-13', deadline: '2026-06-20' }, '2026-06-13')).toEqual({})
    expect(erreursDatesStand({ canal: 'site', dateEnvoi: '2020-01-01', deadline: null }, '2026-06-13')).toEqual({})
  })
})
