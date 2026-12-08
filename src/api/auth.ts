import type { LoginResponse } from '../types/api'
import { api } from './client'

export function login(username: string, password: string) {
  return api<LoginResponse>('/auth/login', { method: 'POST', body: { username, password } })
}
