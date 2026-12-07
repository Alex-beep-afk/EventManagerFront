import { z } from 'zod'

/**
 * Stockage du JWT, observable avec `useSyncExternalStore`.
 *
 * `sessionStorage` plutôt que `localStorage` : le jeton disparaît à la fermeture de l'onglet,
 * ce qui limite son exposition. L'API ne fournit ni cookie httpOnly ni refresh token,
 * et le jeton expire au bout d'une heure côté serveur.
 */
const STORAGE_KEY = 'adem.token'

const ClaimsSchema = z.object({
  username: z.string(),
  exp: z.number(),
})

export type TokenClaims = z.infer<typeof ClaimsSchema>

const listeners = new Set<() => void>()

function notify(): void {
  for (const listener of listeners) {
    listener()
  }
}

function decodeBase64Url(segment: string): string {
  const base64 = segment.replace(/-/g, '+').replace(/_/g, '/')
  const bytes = Uint8Array.from(atob(base64), (char) => char.charCodeAt(0))
  return new TextDecoder().decode(bytes)
}

/** Lit les claims du JWT sans vérifier la signature (vérification faite par l'API). */
export function getTokenClaims(token: string): TokenClaims | null {
  const payload = token.split('.')[1]
  if (!payload) {
    return null
  }
  try {
    const result = ClaimsSchema.safeParse(JSON.parse(decodeBase64Url(payload)))
    return result.success ? result.data : null
  } catch {
    // Jeton illisible (base64 ou JSON invalide) : traité comme absent.
    return null
  }
}

function isUsable(token: string): boolean {
  const claims = getTokenClaims(token)
  return claims !== null && claims.exp * 1000 > Date.now()
}

/** Jeton courant, ou `null` s'il est absent, illisible ou expiré. */
export function getToken(): string | null {
  const token = sessionStorage.getItem(STORAGE_KEY)
  return token !== null && isUsable(token) ? token : null
}

export function setToken(token: string): void {
  sessionStorage.setItem(STORAGE_KEY, token)
  notify()
}

export function clearToken(): void {
  sessionStorage.removeItem(STORAGE_KEY)
  notify()
}

export function subscribeToken(listener: () => void): () => void {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}
