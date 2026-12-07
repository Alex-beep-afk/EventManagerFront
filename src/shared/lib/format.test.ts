import { describe, expect, it } from 'vitest'
import { sansInsecables } from '../../test/texte.ts'
import { dureeJours, formatCentimes, formatHoraires, formatPeriode, partiesDate, pluriel } from './format.ts'

describe('formatPeriode', () => {
  it.each([
    ['2026-06-13', '2026-06-13', '13 juin 2026'],
    ['2026-06-13', '2026-06-14', '13 → 14 juin 2026'],
    ['2026-05-30', '2026-06-01', '30 mai → 1 juin 2026'],
    ['2025-12-28', '2026-01-02', '28 déc. 2025 → 2 janv. 2026'],
  ])('%s → %s donne "%s"', (debut, fin, attendu) => {
    expect(sansInsecables(formatPeriode(debut, fin))).toBe(attendu)
  })
})

describe('partiesDate', () => {
  it('découpe la date sans décalage de fuseau', () => {
    expect(partiesDate('2026-06-08')).toEqual({ jour: '08', mois: 'juin', annee: '2026' })
    expect(partiesDate('2026-01-01')).toEqual({ jour: '01', mois: 'janv', annee: '2026' })
  })
})

describe('dureeJours', () => {
  it('compte les jours inclusivement', () => {
    expect(dureeJours('2026-06-13', '2026-06-13')).toBe(1)
    expect(dureeJours('2026-06-13', '2026-06-15')).toBe(3)
  })
})

describe('formatCentimes', () => {
  it('formate en euros', () => {
    expect(sansInsecables(formatCentimes(123450))).toBe('1 234,50 €')
    expect(sansInsecables(formatCentimes(-5510))).toBe('-55,10 €')
  })
})

describe('pluriel', () => {
  it('accorde selon le nombre', () => {
    expect(pluriel(1, 'commande', 'commandes')).toBe('1 commande')
    expect(pluriel(3, 'commande', 'commandes')).toBe('3 commandes')
  })
})

describe('formatHoraires', () => {
  it('formate les heures à la française, minutes « 00 » omises', () => {
    expect(formatHoraires('09:30', '18:00')).toBe('9h30 – 18h')
    expect(formatHoraires('10:00', null)).toBe('dès 10h')
    expect(formatHoraires(null, '23:45')).toBe('jusqu’à 23h45')
    expect(formatHoraires(null, null)).toBeNull()
  })
})
