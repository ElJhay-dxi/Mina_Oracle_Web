import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import { login } from '../api/auth'
import { setToken, setUnauthorizedHandler } from '../api/client'
import type { CurrentUser, Role } from '../types/api'
import { AuthContext } from './context'

const USER_KEY = 'mo.user'

// Restores the signed-in user after a page refresh, unless the token has expired
function loadUser(): CurrentUser | null {
  try {
    const saved = localStorage.getItem(USER_KEY)
    if (!saved) return null
    const user = JSON.parse(saved) as CurrentUser
    return new Date(user.expiresAt) > new Date() ? user : null
  } catch {
    return null
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<CurrentUser | null>(loadUser)

  const signOut = useCallback(() => {
    setToken(null)
    localStorage.removeItem(USER_KEY)
    setUser(null)
  }, [])

  const signIn = useCallback(async (username: string, password: string) => {
    const result = await login(username, password)
    const current: CurrentUser = {
      username: result.username,
      fullName: result.fullName,
      role: result.role,
      expiresAt: result.expiresAt,
    }
    setToken(result.token)
    localStorage.setItem(USER_KEY, JSON.stringify(current))
    setUser(current)
  }, [])

  // If the API rejects the token (expired), sign out so the login page shows
  useEffect(() => {
    setUnauthorizedHandler(signOut)
    return () => setUnauthorizedHandler(null)
  }, [signOut])

  const hasRole = useCallback(
    (roles: Role[] | 'any') => !!user && (roles === 'any' || roles.includes(user.role)),
    [user],
  )

  const value = useMemo(() => ({ user, signIn, signOut, hasRole }), [user, signIn, signOut, hasRole])

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
