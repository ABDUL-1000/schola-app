/**
 * The Schola family app serves two kinds of account:
 *  - GUARDIAN: parents. Parent dashboard, linked children, and (soon) Kids mode.
 *  - STUDENT: JSS–SS students signing in on their own.
 * Each has its own API prefix and sign-in rules; the saved session remembers which one.
 */
export type Role = 'GUARDIAN' | 'STUDENT'

export interface SessionUser {
  id: string
  name: string
  email: string | null
  photo: string | null
  schoolId: string | null
}

export interface PortalConfig {
  role: Role
  /** API prefix, e.g. "/guardian". */
  prefix: string
  loginPath: string
  refreshPath: string
  logoutPath: string
  /** Label on the sign-in screen. */
  name: string
  /** The login request body. Students may use their email, reg number or matric number. */
  loginBody: (identifier: string, password: string) => Record<string, string>
  /** Turn the login response into the session. */
  readLogin: (data: any) => { user: SessionUser; accessToken: string; refreshToken: string }
}

const fullName = (p: { firstName?: string | null; lastName?: string | null; fullname?: string | null }) =>
  p.fullname || [p.firstName, p.lastName].filter(Boolean).join(' ') || 'Schola user'

export const portals: Record<Role, PortalConfig> = {
  GUARDIAN: {
    role: 'GUARDIAN',
    prefix: '/guardian',
    loginPath: '/guardian/auth/login',
    refreshPath: '/guardian/auth/refresh-token',
    logoutPath: '/guardian/auth/logout',
    name: 'Parent',
    loginBody: (email, password) => ({ email: email.trim().toLowerCase(), password }),
    // { guardian, accessToken, refreshToken }
    readLogin: (d) => {
      const g = d?.guardian
      if (!g?.id || !d?.accessToken) throw new Error('Sign-in failed. Please try again.')
      return {
        user: { id: g.id, name: fullName(g), email: g.email ?? null, photo: g.profileImage ?? null, schoolId: null },
        accessToken: d.accessToken,
        refreshToken: d.refreshToken,
      }
    },
  },
  STUDENT: {
    role: 'STUDENT',
    prefix: '/student',
    loginPath: '/student/auth/login',
    refreshPath: '/student/auth/refresh-token',
    logoutPath: '/student/auth/logout',
    name: 'Student',
    loginBody: (identifier, password) => ({ identifier: identifier.trim(), password }),
    // { student, accessToken, refreshToken }
    readLogin: (d) => {
      const s = d?.student
      if (!s?.id || !d?.accessToken) throw new Error('Sign-in failed. Please try again.')
      return {
        user: { id: s.id, name: fullName(s), email: s.email ?? null, photo: s.profileImage ?? null, schoolId: s.schoolId ?? null },
        accessToken: d.accessToken,
        refreshToken: d.refreshToken,
      }
    },
  },
}

export const portalFor = (role: Role | undefined | null) => portals[role ?? 'GUARDIAN']
