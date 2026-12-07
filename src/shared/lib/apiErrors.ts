import { z } from 'zod'

/** Messages d'erreur par champ, indexés par `propertyPath` (format des 422 d'API Platform). */
export type FieldErrors = Record<string, string[]>

export class ApiError extends Error {
  readonly status: number
  readonly fieldErrors: FieldErrors

  constructor(status: number, message: string, fieldErrors: FieldErrors = {}, options?: ErrorOptions) {
    super(message, options)
    this.name = 'ApiError'
    this.status = status
    this.fieldErrors = fieldErrors
  }
}

/** Status utilisé quand le serveur n'a pas pu être joint (réseau, CORS, serveur arrêté). */
export const NETWORK_ERROR_STATUS = 0

const ViolationsSchema = z.object({
  violations: z.array(z.object({ propertyPath: z.string(), message: z.string() })),
})

// Erreurs RFC 7807 d'API Platform (`detail`) ou erreurs JWT de Lexik (`message`).
const ProblemSchema = z.object({
  detail: z.string().optional(),
  message: z.string().optional(),
})

const DEFAULT_MESSAGES: Record<number, string> = {
  400: 'Requête invalide.',
  401: 'Session expirée, reconnecte-toi.',
  403: 'Accès refusé.',
  404: 'Élément introuvable.',
  422: 'Certaines données sont invalides.',
}

function defaultMessage(status: number): string {
  return (
    DEFAULT_MESSAGES[status] ?? (status >= 500 ? 'Erreur du serveur, réessaie plus tard.' : 'Une erreur est survenue.')
  )
}

function toFieldErrors(violations: { propertyPath: string; message: string }[]): FieldErrors {
  const errors: FieldErrors = {}
  for (const { propertyPath, message } of violations) {
    errors[propertyPath] = [...(errors[propertyPath] ?? []), message]
  }
  return errors
}

/** Construit une `ApiError` à partir d'une réponse HTTP en échec. */
export function toApiError(status: number, body: unknown): ApiError {
  const violations = ViolationsSchema.safeParse(body)
  if (status === 422 && violations.success) {
    return new ApiError(status, defaultMessage(status), toFieldErrors(violations.data.violations))
  }

  // Les messages bruts du serveur (anglais, techniques) ne sont pas affichés pour les 401 et 5xx.
  const problem = ProblemSchema.safeParse(body)
  const serverMessage = problem.success ? (problem.data.detail ?? problem.data.message) : undefined
  const useServerMessage = serverMessage !== undefined && status !== 401 && status < 500

  return new ApiError(status, useServerMessage ? serverMessage : defaultMessage(status))
}

/** Message affichable à l'utilisateur, quelle que soit l'erreur reçue. */
export function getErrorMessage(error: unknown): string {
  if (error instanceof ApiError) {
    return error.message
  }
  return 'Une erreur inattendue est survenue.'
}
