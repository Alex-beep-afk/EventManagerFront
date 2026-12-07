import { describe, expect, it } from 'vitest'
import { centimesEnMontant, montantEnCentimes, sommeMontants } from './montant.ts'

describe('montantEnCentimes', () => {
  it.each([
    ['150.00', 15000],
    ['79.9', 7990],
    ['12', 1200],
    ['0.05', 5],
    ['-12.50', -1250],
  ])('convertit "%s" en %i centimes', (montant, centimes) => {
    expect(montantEnCentimes(montant)).toBe(centimes)
  })

  it.each(['12,50', 'abc', '', '1.234'])('refuse "%s"', (montant) => {
    expect(() => montantEnCentimes(montant)).toThrow()
  })
})

describe('centimesEnMontant', () => {
  it.each([
    [15000, '150.00'],
    [5, '0.05'],
    [-1250, '-12.50'],
    [0, '0.00'],
  ])('convertit %i centimes en "%s"', (centimes, montant) => {
    expect(centimesEnMontant(centimes)).toBe(montant)
  })
})

describe('sommeMontants', () => {
  it("additionne sans erreur d'arrondi flottant", () => {
    expect(sommeMontants(['0.10', '0.20'])).toBe('0.30')
  })

  it('renvoie 0.00 pour une liste vide', () => {
    expect(sommeMontants([])).toBe('0.00')
  })
})
