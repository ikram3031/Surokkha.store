import { LANG } from '@offer/lib/i18n'

// Same-origin proxy in PlexiviaStore/server.ts avoids cross-domain CORS blocks across all tenant domains
const BASE_URL = import.meta.env.VITE_OFFER_API_BASE_URL || '/offer-api'

/** Origin of the API host — uploaded media (`/uploads/...`) is served from here. */
export const API_ORIGIN = import.meta.env.VITE_OFFER_MEDIA_ORIGIN || 'https://api.surokkha.store'

/** Turns an API media path into an absolute URL; absolute/data URLs pass through. */
export function resolveMediaUrl(path?: string): string | undefined {
  if (!path) return undefined
  if (/^(https?:|data:|blob:)/i.test(path) || path.startsWith('//')) return path
  return `${API_ORIGIN}${path.startsWith('/') ? '' : '/'}${path}`
}

const ACCESS_TOKEN_KEY = 'surokkha-access-token'

export function getAccessToken(): string | null {
  try {
    return localStorage.getItem(ACCESS_TOKEN_KEY)
  } catch {
    return null
  }
}

export function setAccessToken(token: string | null) {
  try {
    if (token) localStorage.setItem(ACCESS_TOKEN_KEY, token)
    else localStorage.removeItem(ACCESS_TOKEN_KEY)
  } catch {
    /* ignore storage errors (private mode, blocked storage, ...) */
  }
}

export class ApiError extends Error {
  status: number
  body: unknown
  constructor(message: string, status: number, body: unknown) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.body = body
  }
}

export type QueryParams = Record<string, string | number | boolean | undefined | null>

function toQueryString(params?: QueryParams): string {
  // Ask the API in the language the site shows, so dashboard-authored Bangla names (categories,
  // products) come through instead of their English originals. Fields with no translation fall back
  // to English server-side, so nothing goes blank.
  const search = new URLSearchParams({ lang: LANG })
  if (!params) return `?${search}`
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === null || value === '') continue
    search.set(key, String(value))
  }
  const qs = search.toString()
  return qs ? `?${qs}` : ''
}

interface RequestOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE'
  params?: QueryParams
  body?: unknown
  auth?: boolean
  /** An explicit bearer token (used for customer sessions, which are separate from the staff token). */
  token?: string
  signal?: AbortSignal
  /** Lets the request finish after the page is closed (used by pagehide flushes). */
  keepalive?: boolean
}

async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { method = 'GET', params, body, auth = false, token: bearer, signal, keepalive } = options

  const headers: Record<string, string> = {}
  if (body !== undefined) headers['Content-Type'] = 'application/json'
  if (bearer) {
    headers.Authorization = `Bearer ${bearer}`
  } else if (auth) {
    const token = getAccessToken()
    if (token) headers.Authorization = `Bearer ${token}`
  }

  const res = await fetch(`${BASE_URL}${path}${toQueryString(params)}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
    signal,
    keepalive,
  })

  const text = await res.text()
  const data = text ? safeJsonParse(text) : null

  if (!res.ok) {
    throw new ApiError(extractErrorMessage(data) ?? res.statusText ?? L('Request failed', 'অনুরোধ সম্পন্ন করা যায়নি'), res.status, data)
  }

  return data as T
}

function safeJsonParse(text: string): unknown {
  try {
    return JSON.parse(text)
  } catch {
    return text
  }
}

function extractErrorMessage(data: unknown): string | null {
  if (data && typeof data === 'object' && 'message' in data) {
    const message = (data as { message: unknown }).message
    if (typeof message === 'string') return message
  }
  return null
}

export const api = {
  get: <T>(path: string, params?: QueryParams, options?: Omit<RequestOptions, 'method' | 'params'>) =>
    request<T>(path, { ...options, method: 'GET', params }),
  post: <T>(path: string, body?: unknown, options?: Omit<RequestOptions, 'method' | 'body'>) =>
    request<T>(path, { ...options, method: 'POST', body }),
  put: <T>(path: string, body?: unknown, options?: Omit<RequestOptions, 'method' | 'body'>) =>
    request<T>(path, { ...options, method: 'PUT', body }),
  patch: <T>(path: string, body?: unknown, options?: Omit<RequestOptions, 'method' | 'body'>) =>
    request<T>(path, { ...options, method: 'PATCH', body }),
  delete: <T>(path: string, options?: Omit<RequestOptions, 'method'>) =>
    request<T>(path, { ...options, method: 'DELETE' }),
}

import { L } from '@offer/lib/i18n'