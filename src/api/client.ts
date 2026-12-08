// One place for every call to the API: adds the login token and turns errors into readable messages.

const TOKEN_KEY = 'mo.token'

export class ApiError extends Error {
  status: number

  constructor(status: number, message: string) {
    super(message)
    this.status = status
  }
}

export function getToken(): string | null {
  return localStorage.getItem(TOKEN_KEY)
}

export function setToken(token: string | null): void {
  if (token) localStorage.setItem(TOKEN_KEY, token)
  else localStorage.removeItem(TOKEN_KEY)
}

// Called when the API says the session is no longer valid (set by the auth provider)
let onUnauthorized: (() => void) | null = null
export function setUnauthorizedHandler(handler: (() => void) | null): void {
  onUnauthorized = handler
}

interface RequestOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'DELETE'
  body?: unknown
}

export async function api<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const headers: Record<string, string> = { Accept: 'application/json' }
  const token = getToken()
  if (token) headers.Authorization = `Bearer ${token}`

  let body: BodyInit | undefined
  if (options.body instanceof FormData) {
    body = options.body
  } else if (options.body !== undefined) {
    headers['Content-Type'] = 'application/json'
    body = JSON.stringify(options.body)
  }

  const response = await fetch(`/api${path}`, { method: options.method ?? 'GET', headers, body })

  if (!response.ok) {
    const message = await readError(response)
    // A 401 on any call except login means the token expired or was removed
    if (response.status === 401 && path !== '/auth/login') onUnauthorized?.()
    throw new ApiError(response.status, message)
  }

  if (response.status === 204) return undefined as T
  return (await response.json()) as T
}

async function readError(response: Response): Promise<string> {
  if (response.status === 403) return 'You do not have access to this.'
  try {
    const problem = await response.json()
    if (problem.detail) return problem.detail
    if (problem.errors) return Object.values(problem.errors as Record<string, string[]>).flat().join(' ')
    if (problem.title) return problem.title
  } catch {
    // not JSON, fall through
  }
  if (response.status === 401) return 'Your session has ended. Please sign in again.'
  return `Request failed (${response.status}).`
}

// Downloads a file that needs the login token (a plain link cannot send it)
export async function downloadFile(path: string, fallbackName: string): Promise<void> {
  const token = getToken()
  const response = await fetch(`/api${path}`, { headers: token ? { Authorization: `Bearer ${token}` } : {} })
  if (!response.ok) throw new ApiError(response.status, await readError(response))

  const disposition = response.headers.get('Content-Disposition') ?? ''
  const match = /filename\*?=(?:UTF-8'')?"?([^";]+)"?/i.exec(disposition)
  const name = match ? decodeURIComponent(match[1]) : fallbackName

  const url = URL.createObjectURL(await response.blob())
  const link = document.createElement('a')
  link.href = url
  link.download = name
  link.click()
  URL.revokeObjectURL(url)
}
