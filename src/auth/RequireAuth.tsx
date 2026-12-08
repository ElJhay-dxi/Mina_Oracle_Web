import type { ReactNode } from 'react'
import { Navigate, useLocation } from 'react-router'
import type { Role } from '../types/api'
import { useAuth } from './useAuth'

// Sends signed-out users to the login page, and blocks pages their role cannot use
export function RequireAuth({ roles = 'any', children }: { roles?: Role[] | 'any'; children: ReactNode }) {
  const { user, hasRole } = useAuth()
  const location = useLocation()

  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname }} />
  if (!hasRole(roles)) return <Navigate to="/" replace />
  return children
}
