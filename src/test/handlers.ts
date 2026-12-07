import { http, HttpResponse } from 'msw'

/** URL absolue d'une route de l'API de test (VITE_API_URL défini dans vite.config.ts). */
export function apiUrl(path: string): string {
  return new URL(path, import.meta.env.VITE_API_URL).toString()
}

const collectionVide = { member: [], totalItems: 0 }

/** Réponses par défaut. Un test les surcharge avec `server.use(...)`. */
export const handlers = [
  http.get(apiUrl('/api/evenements'), () => HttpResponse.json(collectionVide)),
  http.get(apiUrl('/api/commandes'), () => HttpResponse.json(collectionVide)),
]
