import { describe, expect, it } from 'vitest'
import { calculerApercu, calculerTotaux, comparerParAnnee, coutsEvenement, margeMoyenne } from './rentabilite.ts'

const festival2026 = {
  dateDebut: '2026-06-13',
  prix: '150.00',
  coutRepas: '30.50',
  coutDeplacement: '45.00',
  coutHebergement: '0.00',
  paiementCb: '620.00',
  paiementEspeces: '200.00',
  chiffreAffaires: '820.00',
  marge: '594.50',
}

const marche2026 = {
  dateDebut: '2026-07-01',
  prix: '80.00',
  coutRepas: '15.00',
  coutDeplacement: '20.10',
  coutHebergement: '60.00',
  paiementCb: '0.00',
  paiementEspeces: '120.00',
  chiffreAffaires: '120.00',
  marge: '-55.10',
}

const salon2025 = { ...festival2026, dateDebut: '2025-03-02' }

describe('coutsEvenement', () => {
  it('additionne prix, repas, déplacement et hébergement en centimes', () => {
    expect(coutsEvenement(festival2026)).toBe(22550)
  })
})

describe('calculerTotaux', () => {
  it('cumule CA, paiements, coûts et marges (négatives comprises)', () => {
    expect(calculerTotaux([festival2026, marche2026])).toEqual({
      nombre: 2,
      chiffreAffaires: 94000,
      paiementsCb: 62000,
      paiementsEspeces: 32000,
      couts: 40060,
      marge: 53940,
    })
  })

  it('renvoie des totaux nuls pour une liste vide', () => {
    expect(calculerTotaux([])).toMatchObject({ nombre: 0, chiffreAffaires: 0, marge: 0 })
  })
})

describe('margeMoyenne', () => {
  it('arrondit au centime et renvoie null sans événement', () => {
    expect(margeMoyenne(calculerTotaux([festival2026, marche2026]))).toBe(26970)
    expect(margeMoyenne(calculerTotaux([]))).toBeNull()
  })
})

describe('comparerParAnnee', () => {
  it('regroupe par année de début, la plus récente en premier', () => {
    const lignes = comparerParAnnee([salon2025, festival2026, marche2026])

    expect(lignes.map((l) => [l.annee, l.nombre, l.marge])).toEqual([
      ['2026', 2, 53940],
      ['2025', 1, 59450],
    ])
  })
})

describe('calculerApercu', () => {
  it('calcule CA et marge depuis la saisie, en ignorant les valeurs invalides', () => {
    const apercu = calculerApercu({
      prix: '150',
      coutRepas: '30.5',
      coutDeplacement: 'abc',
      coutHebergement: '',
      paiementCb: '620',
      paiementEspeces: '200.00',
    })

    expect(apercu).toEqual({ chiffreAffaires: 82000, marge: 63950 })
  })
})
