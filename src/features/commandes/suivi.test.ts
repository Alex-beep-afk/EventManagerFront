import { describe, expect, it } from 'vitest'
import { sansInsecables } from '../../test/texte.ts'
import { compterParStatut, infoDeadline, resumerCommandes, statutSuivant } from './suivi.ts'

const AUJOURDHUI = '2026-06-15'

describe('statutSuivant', () => {
  it('suit le cycle passée → faite → envoyée → reçue', () => {
    expect(statutSuivant('passee')).toBe('faite')
    expect(statutSuivant('faite')).toBe('envoyee')
    expect(statutSuivant('envoyee')).toBe('recue')
    expect(statutSuivant('recue')).toBeNull()
  })
})

describe('infoDeadline', () => {
  const enCours = { statut: 'passee', dateEnvoi: null } as const

  it.each([
    ['2026-06-12', 'retard', 'En retard de 3 jours · 12 juin 2026'],
    ['2026-06-14', 'retard', 'En retard de 1 jour · 14 juin 2026'],
    ['2026-06-15', 'proche', 'Deadline aujourd’hui'],
    ['2026-06-18', 'proche', 'J-3 · 18 juin 2026'],
    ['2026-06-19', 'ok', 'Deadline 19 juin 2026'],
  ])('deadline %s → %s', (deadline, type, texte) => {
    const info = infoDeadline({ ...enCours, deadline }, AUJOURDHUI)
    expect(info?.type).toBe(type)
    expect(sansInsecables(info?.texte)).toBe(texte)
  })

  it('signale l’absence de deadline', () => {
    expect(infoDeadline({ ...enCours, deadline: null }, AUJOURDHUI)).toEqual({
      type: 'aucune',
      texte: 'Pas de deadline',
    })
  })

  it('affiche la date d’envoi une fois expédiée, même si la deadline est dépassée', () => {
    const info = infoDeadline({ statut: 'recue', deadline: '2026-06-01', dateEnvoi: '2026-06-10' }, AUJOURDHUI)
    expect(info?.type).toBe('envoyee')
    expect(sansInsecables(info?.texte)).toBe('Envoyée le 10 juin 2026')
  })
})

describe('compterParStatut et resumerCommandes', () => {
  const commandes = [
    { canal: 'evenement', montant: '20.00', statut: 'passee', deadline: '2026-06-01', dateEnvoi: null },
    { canal: 'instagram', montant: '45.90', statut: 'faite', deadline: '2026-06-30', dateEnvoi: null },
    { canal: 'site', montant: '0.00', statut: 'envoyee', deadline: '2026-06-01', dateEnvoi: '2026-06-02' },
  ] as const

  it('compte chaque statut', () => {
    expect(compterParStatut([...commandes])).toEqual({ passee: 1, faite: 1, envoyee: 1, recue: 0 })
  })

  it('résume : retards (hors expédiées), ventes en ligne et sur stand', () => {
    const sansMontant = { ...commandes[0], montant: null, deadline: null }
    expect(resumerCommandes([...commandes, sansMontant], AUJOURDHUI)).toEqual({
      nombre: 4,
      enRetard: 1,
      nombreEnLigne: 2,
      nombreSurStand: 2,
      ventesEnLigne: 4590,
      ventesSurStand: 2000,
    })
  })
})
