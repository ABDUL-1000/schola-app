import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { AppState } from 'react-native'
import { api, ensureSession } from './api'
import { loadSession, onSessionChange, saveSession } from './session'
import type { Session } from './session'
import { portalFor } from '@/portal'
import { signOutOfLearn } from '@/kids/sign-out'
import { clearOfflineCache } from './offline-cache'
import type { Role } from '@/portal'

/**
 * Who is signed in: a parent (GUARDIAN) or a student. The role decides which
 * dashboard opens and which API the session belongs to.
 */

type Status = 'loading' | 'signedOut' | 'signedIn'

interface AuthValue {
  status: Status
  session: Session | null
  role: Role | null
  /** `schoolId`: only when two schools share a student's number and password (they picked theirs). */
  signIn: (role: Role, identifier: string, password: string, schoolId?: string) => Promise<void>
  signOut: () => Promise<void>
}

const AuthContext = createContext<AuthValue | null>(null)

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [status, setStatus] = useState<Status>('loading')
  const [session, setSession] = useState<Session | null>(null)

  // Start up: read the saved session.
  useEffect(() => {
    void (async () => {
      const s = await loadSession()
      // Sessions saved before roles existed can't be trusted: sign in again.
      const valid = s && s.role ? s : null
      if (s && !valid) await saveSession(null)
      setSession(valid)
      setStatus(valid ? 'signedIn' : 'signedOut')
      if (valid) void ensureSession()
    })()
    // The API client clears the session when it can't be refreshed: go to sign-in.
    return onSessionChange((s) => {
      setSession(s)
      if (!s) setStatus('signedOut')
    })
  }, [])

  // Re-check the session when the app comes back to the foreground.
  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') void ensureSession()
    })
    return () => sub.remove()
  }, [])

  const signIn = useCallback(async (role: Role, identifier: string, password: string, schoolId?: string) => {
    const portal = portalFor(role)
    const res = await api.post(portal.loginPath, { ...portal.loginBody(identifier, password), ...(schoolId ? { schoolId } : {}) })
    const s = portal.readLogin(res.data.data)
    await saveSession({ role, ...s })
    setStatus('signedIn')
  }, [])

  const signOut = useCallback(async () => {
    const role = session?.role
    if (role) await api.post(portalFor(role).logoutPath).catch(() => undefined)
    // Kids mode: upload any results still waiting, then forget this account's saved lessons.
    await signOutOfLearn()
    // Results, fees and report cards saved for offline belong to this account.
    await clearOfflineCache()
    await saveSession(null)
    setStatus('signedOut')
  }, [session?.role])

  const value = useMemo(() => ({ status, session, role: session?.role ?? null, signIn, signOut }), [status, session, signIn, signOut])
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const v = useContext(AuthContext)
  if (!v) throw new Error('useAuth must be used inside AuthProvider')
  return v
}
