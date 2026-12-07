import { z } from 'zod'
import { ApiError, NETWORK_ERROR_STATUS, toApiError } from './apiErrors.ts'
import { clearToken, getToken } from './authToken.ts'

const envResult = z.url().safeParse(import.meta.env.VITE_API_URL)
if (!envResult.success) {
  throw new Error('VITE_API_URL manquante ou invalide : copier .env.example en .env.local et la renseigner.')
}

/** Origine du backend (ex. `http://localhost:8000`). Les chemins et IRI commencent par `/api`. */
export const API_URL = envResult.data

type HttpMethod = 'GET' | 'POST' | 'PATCH' | 'DELETE'

export interface ApiFetchOptions {
  method?: HttpMethod
  body?: unknown
  signal?: AbortSignal
  /** `false` pour une route publique (login) : pas de jeton, et un 401 ne déconnecte pas. */
  auth?: boolean
}

async function readBody(response: Response): Promise<unknown> {
  const text = await response.text()
  if (text === '') {
    return null
  }
  try {
    return JSON.parse(text)
  } catch {
    return text
  }
}

/** Appel HTTP brut vers l'API. Lève une `ApiError` pour toute réponse en échec. */
export async function apiFetch(path: string, options: ApiFetchOptions = {}): Promise<unknown> {
  const { method = 'GET', body, signal, auth = true } = options

  const headers = new Headers({ Accept: 'application/ld+json' })
  if (body !== undefined) {
    headers.set('Content-Type', method === 'PATCH' ? 'application/merge-patch+json' : 'application/json')
  }
  const token = auth ? getToken() : null
  if (token !== null) {
    headers.set('Authorization', `Bearer ${token}`)
  }

  let response: Response
  try {
    response = await fetch(new URL(path, API_URL), {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
      signal,
    })
  } catch (error) {
    // Une annulation (changement de page, nouvelle requête) n'est pas une erreur réseau.
    if (signal?.aborted) {
      throw error
    }
    throw new ApiError(NETWORK_ERROR_STATUS, 'Impossible de joindre le serveur.', {}, { cause: error })
  }

  const data = await readBody(response)
  if (!response.ok) {
    if (auth && response.status === 401) {
      clearToken()
    }
    throw toApiError(response.status, data)
  }
  return data
}

/** Appel HTTP dont la réponse est validée par un schéma Zod. */
export async function apiRequest<Schema extends z.ZodType>(
  path: string,
  schema: Schema,
  options?: ApiFetchOptions,
): Promise<z.output<Schema>> {
  const data = await apiFetch(path, options)
  const result = schema.safeParse(data)
  if (!result.success) {
    console.error(`Réponse inattendue pour ${path}`, z.prettifyError(result.error))
    throw new ApiError(500, 'Réponse inattendue du serveur.', {}, { cause: result.error })
  }
  return result.data
}

/** Construit une query string en ignorant les valeurs vides. */
export function toSearchParams(params: Record<string, string | number | undefined>): string {
  const search = new URLSearchParams()
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== '') {
      search.set(key, String(value))
    }
  }
  const query = search.toString()
  return query === '' ? '' : `?${query}`
}
