import { describe, expect, it } from 'vitest'
import { ecrireFiltresUrl, lireFiltresUrl } from './filtres.ts'

describe('lireFiltresUrl', () => {
  it('lit les filtres et la page', () => {
    const params = new URLSearchParams('ville=Lyon&statut=termine&apres=2026-01-01&tri=chiffreAffaires:asc&page=3')

    expect(lireFiltresUrl(params)).toEqual({
      filtres: {
        ville: 'Lyon',
        statut: 'termine',
        dateDebutApres: '2026-01-01',
        ordre: 'chiffreAffaires:asc',
      },
      page: 3,
    })
  })

  it('ignore les valeurs invalides au lieu d’échouer', () => {
    const params = new URLSearchParams('statut=inconnu&apres=2026-02-30&tri=n_importe&page=-2&ville=')

    expect(lireFiltresUrl(params)).toEqual({ filtres: {}, page: 1 })
  })
})

describe('ecrireFiltresUrl', () => {
  it('omet les valeurs vides et par défaut', () => {
    const params = ecrireFiltresUrl({ titre: '  ', ville: 'Lyon', ordre: 'dateDebut:desc' }, 1)

    expect(params.toString()).toBe('ville=Lyon')
  })

  it('fait l’aller-retour avec lireFiltresUrl', () => {
    const filtres = { titre: 'Festival', organisateurNom: 'Asso', statut: 'prevu', ordre: 'dateDebut:asc' } as const

    expect(lireFiltresUrl(ecrireFiltresUrl(filtres, 2))).toEqual({ filtres, page: 2 })
  })
})
