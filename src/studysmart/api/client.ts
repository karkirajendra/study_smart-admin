import axios, { type AxiosRequestConfig } from 'axios'

/**
 * Dedicated HTTP client for StudySmart. It handles bearer-token auth and redirects to the StudySmart sign-in on 401.
 */
const TOKEN_KEY = 'studysmart_token'
const USER_KEY = 'studysmart_user'

export interface StudySmartUser {
  id: number
  name: string
  email: string
  role: string
  can_manage_content: boolean
  permissions?: string[]
}

export const studySmartSession = {
  getToken(): string | null {
    try {
      return window.localStorage.getItem(TOKEN_KEY)
    } catch {
      return null
    }
  },
  getUser(): StudySmartUser | null {
    try {
      const raw = window.localStorage.getItem(USER_KEY)

      return raw ? (JSON.parse(raw) as StudySmartUser) : null
    } catch {
      return null
    }
  },
  save(token: string, user: StudySmartUser): void {
    window.localStorage.setItem(TOKEN_KEY, token)
    window.localStorage.setItem(USER_KEY, JSON.stringify(user))
  },
  clear(): void {
    window.localStorage.removeItem(TOKEN_KEY)
    window.localStorage.removeItem(USER_KEY)
  },
}

export const studySmartClient = axios.create({
  baseURL: `${import.meta.env.VITE_API_URL ?? ''}/api/v1/studysmart`,
  headers: { Accept: 'application/json' },
})

studySmartClient.interceptors.request.use(config => {
  const token = studySmartSession.getToken()
  if (token) config.headers.Authorization = `Bearer ${token}`

  return config
})

studySmartClient.interceptors.response.use(
  response => response.data,
  error => {
    if (error.response?.status === 401) {
      studySmartSession.clear()
      if (!window.location.pathname.startsWith('/studysmart/login'))
        window.location.href = '/studysmart/login'
    }

    return Promise.reject({
      status: error.response?.status,
      message: error.response?.data?.message || error.message,
      errors: error.response?.data?.errors ?? null,
    })
  },
)

/** First readable message from an API error, including Laravel validation errors. */
export const errorMessage = (error: unknown): string => {
  const e = error as { message?: string; errors?: Record<string, string[]> | null }
  if (e?.errors) {
    const first = Object.values(e.errors)[0]?.[0]
    if (first) return first
  }

  return e?.message || 'Something went wrong. Please try again.'
}

/**
 * Typed wrappers: the interceptor above returns the response body, so these resolve to the body type T.
 */
export const http = {
  get: <T>(url: string, config?: AxiosRequestConfig) =>
    studySmartClient.get(url, config) as unknown as Promise<T>,
  post: <T = unknown>(url: string, data?: unknown) =>
    studySmartClient.post(url, data) as unknown as Promise<T>,
  put: <T = unknown>(url: string, data?: unknown) =>
    studySmartClient.put(url, data) as unknown as Promise<T>,
  delete: <T = unknown>(url: string, data?: unknown) =>
    studySmartClient.delete(url, data === undefined ? undefined : { data }) as unknown as Promise<T>,
}
