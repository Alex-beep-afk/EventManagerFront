import { createContext } from 'react'
import type { LoginInput } from './api.ts'

export interface AuthUser {
  email: string
}

export interface AuthContextValue {
  user: AuthUser | null
  login: (credentials: LoginInput) => Promise<void>
  logout: () => void
}

export const AuthContext = createContext<AuthContextValue | null>(null)
