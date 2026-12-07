import { describe, expect, it } from 'vitest'
import { getErrorMessage, toApiError } from './apiErrors.ts'

describe('toApiError', () => {
  it('regroupe les violations 422 par champ', () => {
    const error = toApiError(422, {
      detail: 'evenement: ...\nmontant: ...',
      violations: [
        {
          propertyPath: 'evenement',
          message: 'Une commande en ligne ne doit pas être liée à un événement.',
          code: null,
        },
        { propertyPath: 'montant', message: 'Le montant est obligatoire.', code: null },
        { propertyPath: 'montant', message: 'Montant invalide.', code: null },
      ],
    })

    expect(error.status).toBe(422)
    expect(error.fieldErrors).toEqual({
      evenement: ['Une commande en ligne ne doit pas être liée à un événement.'],
      montant: ['Le montant est obligatoire.', 'Montant invalide.'],
    })
  })

  it('reprend le `detail` d’une erreur 4xx', () => {
    expect(toApiError(400, { detail: 'Corps JSON invalide' }).message).toBe('Corps JSON invalide')
  })

  it('n’expose pas le message technique d’un 401 ou d’un 5xx', () => {
    expect(toApiError(401, { message: 'Expired JWT Token' }).message).toBe('Session expirée, reconnecte-toi.')
    expect(toApiError(500, { detail: 'SQLSTATE[...]' }).message).toBe('Erreur du serveur, réessaie plus tard.')
  })
})

describe('getErrorMessage', () => {
  it('renvoie un message générique pour une erreur inconnue', () => {
    expect(getErrorMessage(new TypeError('x is undefined'))).toBe('Une erreur inattendue est survenue.')
  })
})
