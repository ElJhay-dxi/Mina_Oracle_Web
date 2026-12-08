import { createContext } from 'react'
import type { CurrentUser, Role } from '../types/api'

export interface AuthState {
  user: CurrentUser | null
  signIn: (username: string, password: string) => Promise<void>
  signOut: () => void
  hasRole: (roles: Role[] | 'any') => boolean
}

export const AuthContext = createContext<AuthState | null>(null)
