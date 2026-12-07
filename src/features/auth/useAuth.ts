import { use } from 'react'
import { AuthContext, type AuthContextValue } from './authContext.ts'

export function useAuth(): AuthContextValue {
  const context = use(AuthContext)
  if (context === null) {
    throw new Error('useAuth doit être utilisé sous <AuthProvider>.')
  }
  return context
}
