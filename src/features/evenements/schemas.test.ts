import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { z } from 'zod'
import { EvenementInputSchema } from './schemas.ts'

const saisie = {
  titre: 'Festival',
  description: '',
  dateDebut: '2026-06-13',
  dateFin: '2026-06-14',
  organisateurNom: 'Asso',
  organisateurContact: '',
  lieu: 'Parc',
  ville: 'Lyon',
  prix: '0',
  coutRepas: '0',
  coutDeplacement: '0',
  coutHebergement: '0',
  paiementCb: '0',
  paiementEspeces: '0',
  statut: 'prevu',
}

function erreurs(donnees: Record<string, string>) {
  const resultat = EvenementInputSchema.safeParse(donnees)
  return resultat.success ? {} : z.flattenError(resultat.error).fieldErrors
}

describe('EvenementInputSchema — statut « Prévu » et date passée', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(new Date('2026-06-14T10:00:00'))
  })
  afterEach(() => vi.useRealTimers())

  it('refuse « Prévu » pour un événement terminé avant aujourd’hui', () => {
    expect(erreurs({ ...saisie, dateDebut: '2026-06-12', dateFin: '2026-06-13' }).statut).toEqual([
      'Cet événement est déjà passé : choisis « Terminé » ou « Annulé ».',
    ])
  })

  it('accepte « Prévu » le dernier jour de l’événement et dans le futur', () => {
    expect(erreurs(saisie).statut).toBeUndefined()
    expect(erreurs({ ...saisie, dateDebut: '2026-07-01', dateFin: '2026-07-01' }).statut).toBeUndefined()
  })

  it('accepte « Terminé » et « Annulé » pour un événement passé', () => {
    const passe = { ...saisie, dateDebut: '2026-01-10', dateFin: '2026-01-10' }
    expect(erreurs({ ...passe, statut: 'termine' })).toEqual({})
    expect(erreurs({ ...passe, statut: 'annule' })).toEqual({})
  })
})

describe('EvenementInputSchema — heures', () => {
  const futur = { ...saisie, dateDebut: '2099-06-13', dateFin: '2099-06-13' }

  it('accepte des heures absentes ou une seule heure', () => {
    expect(erreurs({ ...futur, heureDebut: '', heureFin: '' })).toEqual({})
    expect(erreurs({ ...futur, heureDebut: '10:00', heureFin: '' })).toEqual({})
  })

  it('refuse une heure de fin avant ou égale au début sur une journée', () => {
    expect(erreurs({ ...futur, heureDebut: '10:00', heureFin: '10:00' }).heureFin).toBeDefined()
    expect(erreurs({ ...futur, heureDebut: '18:00', heureFin: '10:00' }).heureFin).toBeDefined()
  })

  it('accepte une heure de fin plus tôt sur plusieurs jours', () => {
    expect(erreurs({ ...futur, dateFin: '2099-06-14', heureDebut: '18:00', heureFin: '10:00' })).toEqual({})
  })

  it('refuse un format d’heure invalide', () => {
    expect(erreurs({ ...futur, heureDebut: '25:00' }).heureDebut).toEqual(['Heure invalide (format HH:MM).'])
  })
})
