import { describe, expect, it } from 'vitest'
import { CommandeInputSchema, compterParEvenement, toCommandePayload } from './schemas.ts'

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
