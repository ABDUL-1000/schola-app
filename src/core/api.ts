import axios, { type AxiosError, type InternalAxiosRequestConfig } from 'axios'
import { API_URL } from './config'
import { getSession, saveSession, tokenExpiry } from './session'
import { portalFor } from '@/portal'

/**
 * The API client (same rules as the web portals):
 *  - sends the session token; refreshes it once when it has expired;
 *  - signs out when the session can't be refreshed;
 *  - sign-in requests never use (or are treated as) an old session;
 *  - errors carry the server's message (`err.message`, and `err.response.data.message`).
 */

export class APIError extends Error {
  response?: { status: number; data: any }
  constructor(
    public statusCode: number,
    message: string,
    public data?: any,
  ) {
    super(message)
    this.name = 'APIError'
    if (statusCode > 0) this.response = { status: statusCode, data: data ?? { message } }
  }
}

/** The message to show for any error. */
export const errorText = (e: unknown, fallback = 'Something went wrong') => (e as { message?: string } | null)?.message || fallback

const SIGN_IN = /\/auth\/(login|register|verify-email|resend-code|password\/(forgot|verify-otp|reset)|forgot-password|verify-reset-otp|reset-password|request-otp|verify-otp)\b/

export const api = axios.create({ baseURL: API_URL, timeout: 30000, headers: { 'Content-Type': 'application/json' } })

let refreshing: Promise<string | null> | null = null
async function refresh(): Promise<string | null> {
  const s = getSession()
  if (!s?.refreshToken) return null
  if (!refreshing) {
    refreshing = axios
      .post(`${API_URL}${portalFor(s.role).refreshPath}`, { refreshToken: s.refreshToken })
      .then(async (r) => {
        const d = r.data?.data ?? {}
        const accessToken: string | undefined = d.accessToken ?? d.tokens?.accessToken
        const refreshToken: string = d.refreshToken ?? d.tokens?.refreshToken ?? s.refreshToken
        if (!accessToken) return null
        await saveSession({ ...s, accessToken, refreshToken })
        return accessToken
      })
      .catch(() => null)
      .finally(() => {
        refreshing = null
      })
  }
  return refreshing
}

/** Session over: clear it (the app returns to sign-in). */
async function endSession() {
  if (getSession()) await saveSession(null)
}

/** Make sure the session is still good (called when the app comes back to the foreground). */
export async function ensureSession() {
  const s = getSession()
  if (!s) return false
  const exp = tokenExpiry(s.accessToken)
  if (exp && exp > Date.now() + 30_000) return true
  if (await refresh()) return true
  await endSession()
  return false
}

api.interceptors.request.use(async (config: InternalAxiosRequestConfig) => {
  if (SIGN_IN.test(String(config.url ?? ''))) return config
  let token = getSession()?.accessToken
  const exp = token ? tokenExpiry(token) : null
  if (token && exp && exp <= Date.now() + 10_000) {
    token = (await refresh()) ?? undefined
    if (!token) await endSession()
  }
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

api.interceptors.response.use(
  (res) => {
    if (res.data && typeof res.data === 'object' && res.data.success === false) {
      throw new APIError(res.status, res.data.message || 'Something went wrong', res.data)
    }
    return res
  },
  async (error: AxiosError) => {
    const original = error.config as (InternalAxiosRequestConfig & { _retry?: boolean }) | undefined
    const sentWithSession = !!original?.headers?.Authorization
    const isSignIn = SIGN_IN.test(String(original?.url ?? ''))
    if (error.response?.status === 401 && original && !original._retry && sentWithSession && !isSignIn) {
      original._retry = true
      const token = await refresh()
      if (token) {
        original.headers.Authorization = `Bearer ${token}`
        return api(original)
      }
      await endSession()
    }
    if (error.response) {
      const data = error.response.data as { message?: string } | undefined
      return Promise.reject(new APIError(error.response.status, data?.message || error.message, data))
    }
    return Promise.reject(new APIError(0, 'No internet connection. Check your network and try again.'))
  },
)

/** Unwrap the API's { success, message, data } envelope. */
export async function get<T>(url: string, params?: Record<string, unknown>) {
  return (await api.get(url, { params })).data.data as T
}
export async function post<T>(url: string, body?: unknown) {
  return (await api.post(url, body)).data.data as T
}
