import * as SecureStore from 'expo-secure-store'
import type { Role, SessionUser } from '@/portal'

/**
 * The signed-in session, kept in the phone's secure storage (Keychain on iOS,
 * Keystore-backed on Android). Tokens never go to plain AsyncStorage.
 */

export interface Session {
  /** Parent or student account. */
  role: Role
  user: SessionUser
  accessToken: string
  refreshToken: string
}

const KEY = 'schola.session'
const opts = { keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY }

let current: Session | null = null
const listeners = new Set<(s: Session | null) => void>()

export const getSession = () => current

export async function loadSession() {
  try {
    const raw = await SecureStore.getItemAsync(KEY, opts)
    current = raw ? (JSON.parse(raw) as Session) : null
  } catch {
    current = null
  }
  return current
}

export async function saveSession(s: Session | null) {
  current = s
  if (s) await SecureStore.setItemAsync(KEY, JSON.stringify(s), opts)
  else await SecureStore.deleteItemAsync(KEY, opts)
  listeners.forEach((l) => l(s))
}

export function onSessionChange(l: (s: Session | null) => void) {
  listeners.add(l)
  return () => {
    listeners.delete(l)
  }
}

/** When a JWT expires (ms), read from its payload; null if unreadable. */
export function tokenExpiry(token: string): number | null {
  try {
    const part = token.split('.')[1]
    if (!part) return null
    const json = JSON.parse(decodeBase64Url(part)) as { exp?: number }
    return typeof json.exp === 'number' ? json.exp * 1000 : null
  } catch {
    return null
  }
}

const B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/'
function decodeBase64Url(input: string) {
  const s = input.replace(/-/g, '+').replace(/_/g, '/')
  let bits = 0
  let value = 0
  const bytes: number[] = []
  for (const ch of s) {
    const i = B64.indexOf(ch)
    if (i < 0) continue
    value = (value << 6) | i
    bits += 6
    if (bits >= 8) {
      bits -= 8
      bytes.push((value >> bits) & 0xff)
    }
  }
  // UTF-8 decode.
  return decodeURIComponent(bytes.map((b) => `%${b.toString(16).padStart(2, '0')}`).join(''))
}
