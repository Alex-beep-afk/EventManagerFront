import { QueryClient } from '@tanstack/react-query'
import { ApiError } from './apiErrors.ts'

const MAX_RETRIES = 1

/** Une erreur 4xx (requête invalide, non autorisé, introuvable) ne se corrige pas en réessayant. */
function shouldRetry(failureCount: number, error: Error): boolean {
  const isClientError = error instanceof ApiError && error.status >= 400 && error.status < 500
  return !isClientError && failureCount < MAX_RETRIES
}

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      retry: shouldRetry,
      refetchOnWindowFocus: false,
    },
  },
})
