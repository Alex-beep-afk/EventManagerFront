import { useQueryClient } from '@tanstack/react-query'
import { useSyncExternalStore, type ReactNode } from 'react'
import { clearToken, getToken, getTokenClaims, setToken, subscribeToken } from '../../shared/lib/authToken.ts'
import { login as loginRequest, type LoginInput } from './api.ts'
import { AuthContext } from './authContext.ts'

interface AuthProviderProps {
  children: ReactNode
}

export function AuthProvider({ children }: AuthProviderProps) {
  const queryClient = useQueryClient()
  // Se met à jour au login, au logout, et quand l'API répond 401 (jeton expiré).
  const token = useSyncExternalStore(subscribeToken, getToken)
  const claims = token === null ? null : getTokenClaims(token)

  async function login(credentials: LoginInput): Promise<void> {
    setToken(await loginRequest(credentials))
  }

  function logout(): void {
    clearToken()
    queryClient.clear()
  }

  const user = claims === null ? null : { email: claims.username }

  return <AuthContext value={{ user, login, logout }}>{children}</AuthContext>
}
