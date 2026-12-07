import { describe, expect, it } from 'vitest'
import { ecrireFiltresUrl, evenementIdDepuisIri, evenementIri, lireFiltresUrl } from './filtres.ts'

describe('lireFiltresUrl', () => {
  it('lit les filtres et la demande de création', () => {
    expect(lireFiltresUrl(new URLSearchParams('evenement=3&nouvelle=1&statut=faite&tri=dateCommande:desc'))).toEqual({
      filtres: { evenementId: 3, statut: 'faite', ordre: 'dateCommande:desc' },
      nouvelle: true,
    })
  })

  it('ignore les valeurs invalides', () => {
    expect(lireFiltresUrl(new URLSearchParams('evenement=abc&canal=pigeon&statut=x&nouvelle=oui&client='))).toEqual({
      filtres: {},
      nouvelle: false,
    })
  })
})

describe('ecrireFiltresUrl', () => {
  it('fait l’aller-retour, sans le tri par défaut', () => {
    const filtres = { clientNom: 'Awa', canal: 'instagram', statut: 'passee', ordre: 'deadline:asc' } as const
    const params = ecrireFiltresUrl(filtres)

    expect(params.toString()).toBe('client=Awa&canal=instagram&statut=passee')
    expect(lireFiltresUrl(params).filtres).toEqual({ clientNom: 'Awa', canal: 'instagram', statut: 'passee' })
  })
})

describe('IRI des événements', () => {
  it('convertit dans les deux sens', () => {
    expect(evenementIri(12)).toBe('/api/evenements/12')
    expect(evenementIdDepuisIri('/api/evenements/12')).toBe(12)
    expect(evenementIdDepuisIri('/api/commandes/12')).toBeNull()
  })
})
