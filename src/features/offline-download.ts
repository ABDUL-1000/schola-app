import { useEffect, useSyncExternalStore } from 'react'
import { AppState } from 'react-native'
import AsyncStorage from '@react-native-async-storage/async-storage'
import NetInfo from '@react-native-community/netinfo'
import { getCached } from '@/core/offline-cache'
import type { Role } from '@/portal'

/**
 * Saves the school side of the app on the phone as soon as it's online, so parents and
 * students can open it without internet even if they never visited those screens:
 *  - parents: each linked child's overview, attendance, fees, results, report cards, ID card;
 *  - students: their results, report cards, ID card and practice summary.
 * It fills the same copies the screens fall back to (getCached), so the screens don't change.
 * Runs after sign-in, when the app opens, and when the internet comes back, if the last
 * download is older than FRESH_FOR. (Kids lessons have their own offline saving.)
 */

const OFFLINE_READY = 'schola.offlineReady'
const FRESH_FOR = 6 * 60 * 60_000
const AT_ONCE = 3
/** Newest report cards kept per child (three sessions of terms). */
const REPORT_CARDS = 9

export interface OfflineReady {
  at: number
  /** Children (parents) or 1 (a student). */
  people: number
  reportCards: number
  failed: number
}
interface State {
  ready: OfflineReady | null
  running: boolean
}

let state: State = { ready: null, running: false }
const listeners = new Set<() => void>()
const set = (next: Partial<State>) => {
  state = { ...state, ...next }
  listeners.forEach((l) => l())
}
const subscribe = (l: () => void) => {
  listeners.add(l)
  return () => {
    listeners.delete(l)
  }
}

let loaded: Promise<void> | null = null
const load = () =>
  (loaded ??= AsyncStorage.getItem(OFFLINE_READY)
    .then((raw) => set({ ready: raw ? (JSON.parse(raw) as OfflineReady) : null }))
    .catch(() => undefined))

interface ResultSession {
  terms?: { termId: string; isPublished?: boolean }[]
}

async function runAll(jobs: (() => Promise<unknown>)[]) {
  let failed = 0
  let next = 0
  const worker = async () => {
    while (next < jobs.length) {
      const job = jobs[next++]
      try {
        await job()
      } catch {
        failed++
      }
    }
  }
  await Promise.all(Array.from({ length: Math.min(AT_ONCE, jobs.length) }, worker))
  return failed
}

/** Published terms, newest first (the history lists the newest session first). */
const publishedTerms = (history: ResultSession[] | null) =>
  (history ?? [])
    .flatMap((s) => s.terms ?? [])
    .filter((t) => t.isPublished !== false)
    .slice(0, REPORT_CARDS)
    .map((t) => t.termId)

/** Everything about one student; `base` is /guardian/students/:id or null for the signed-in student. */
async function studentJobs(base: string | null) {
  const p = (guardian: string, student: string) => (base ? `${base}${guardian}` : student)
  const history = await getCached<ResultSession[] | null>(p('/report-sheets', '/student/report-sheets/history')).catch(() => null)
  const terms = publishedTerms(history)
  const jobs: (() => Promise<unknown>)[] = [
    () => getCached(p('/id-card', '/student/id-card')),
    () => getCached(p('/modules', '/student/modules')),
    ...terms.map((t) => () => getCached(p(`/report-sheets/${t}`, `/student/report-sheets/${t}`))),
  ]
  if (base) jobs.push(() => getCached(`${base}/overview`), () => getCached(`${base}/attendance`), () => getCached(`${base}/finance/bills`))
  else jobs.push(() => getCached('/student/practice/hub'), () => getCached('/student/attendance'))
  return { jobs, reportCards: terms.length, historyFailed: history === null }
}

/** Download everything for offline now (skipped without internet or if already running). */
export async function downloadForOffline(role: Role) {
  await load()
  if (state.running) return
  if ((await NetInfo.fetch()).isConnected === false) return
  set({ running: true })
  try {
    let failed = 0
    let people = 0
    let reportCards = 0
    const jobs: (() => Promise<unknown>)[] = []
    const bases: (string | null)[] = []
    if (role === 'GUARDIAN') {
      const children = await getCached<{ id: string }[]>('/guardian/students').catch(() => null)
      if (!children) failed++
      for (const ch of children ?? []) bases.push(`/guardian/students/${ch.id}`)
    } else {
      bases.push(null)
    }
    for (const base of bases) {
      const s = await studentJobs(base)
      jobs.push(...s.jobs)
      reportCards += s.reportCards
      if (s.historyFailed) failed++
      people++
    }
    failed += await runAll(jobs)
    const ready: OfflineReady = { at: Date.now(), people, reportCards, failed }
    await AsyncStorage.setItem(OFFLINE_READY, JSON.stringify(ready)).catch(() => undefined)
    set({ ready })
  } finally {
    set({ running: false })
  }
}

async function downloadIfStale(role: Role) {
  await load()
  const r = state.ready
  if (!r || r.failed > 0 || Date.now() - r.at > FRESH_FOR) await downloadForOffline(role)
}

/** Keep the offline copies fresh while signed in (mount once; role is null when signed out). */
export function useOfflineDownload(role: Role | null) {
  useEffect(() => {
    if (!role) {
      // Signed out: the next person starts with nothing saved.
      loaded = null
      set({ ready: null })
      return
    }
    void downloadIfStale(role)
    const app = AppState.addEventListener('change', (s) => {
      if (s === 'active') void downloadIfStale(role)
    })
    const net = NetInfo.addEventListener((s) => {
      if (s.isConnected) void downloadIfStale(role)
    })
    return () => {
      app.remove()
      net()
    }
  }, [role])
}

/** What's saved for offline, and whether a download is running. */
export function useOfflineReady() {
  useEffect(() => {
    void load()
  }, [])
  return useSyncExternalStore(subscribe, () => state)
}
