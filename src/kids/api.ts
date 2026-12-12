import { useCallback } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { api, get, post } from '@/core/api'
import { getSession } from '@/core/session'
import type { PlayableLesson } from './engine'
import { applyPending, cached, keepCopy, offlineLesson, pendingFor, saveLessonForOffline } from './offline'

/**
 * Schola Learn on the server (backend: app/routes/learning.route.ts).
 * Parents reach it at /guardian/learning, students at /student/learning.
 * Every read keeps a copy on the phone so Kids mode still opens with no internet.
 */

const base = () => (getSession()?.role === 'STUDENT' ? '/student/learning' : '/guardian/learning')

export interface Learner {
  id: string
  name: string
  avatar: string | null
  birthYear: number | null
  studentId: string | null
}
export interface LearnerSuggestion {
  studentId: string
  name: string
  photo: string | null
  className: string | null
}
export interface CatalogLesson {
  id: string
  title: string
  summary: string | null
  kind: 'LESSON' | 'STORY' | 'REVIEW'
  minutes: number
  alwaysFree: boolean
  version: number
  free: boolean
  /** Paid lesson and no plan yet. */
  needsPlan: boolean
  state: 'done' | 'open' | 'locked'
  stars: number
  bestScore: number
}
export interface CatalogCourse {
  id: string
  key: string
  title: string
  description: string | null
  world: string | null
  guide: string | null
  level: string | null
  subject: string | null
  completed: number
  total: number
  units: { id: string; title: string; lessons: CatalogLesson[] }[]
}
export interface Sticker {
  key: string
  title: string
}
export interface Rewards {
  stars: number
  coins: number
  lessons: number
  /** Days in a row with a lesson played. */
  streak: number
  playedToday: boolean
  stickers: Sticker[]
  allStickers: Sticker[]
}
export interface Catalog {
  learner: { id: string; name: string; avatar: string | null }
  track: 'KIDS' | 'STUDENT'
  hasPlan: boolean
  rewards: Rewards
  selling: boolean
  courses: CatalogCourse[]
}
export interface Attempt {
  clientId: string
  lessonId: string
  score: number
  seconds: number
  missed: string[]
  correct: string[]
  playedAt: string
}

/** No internet (or the server can't be reached) rather than a real "no". */
export const isOffline = (e: unknown) => (e as { statusCode?: number } | null)?.statusCode === 0

/** Ask the server; if there's no internet, use the copy kept last time. */
async function withCopy<T>(key: string, load: () => Promise<T>): Promise<T> {
  try {
    const fresh = await load()
    void keepCopy(key, fresh)
    return fresh
  } catch (e) {
    if (isOffline(e)) {
      const copy = await cached<T>(key)
      if (copy) return copy
    }
    throw e
  }
}

// ── Children (parents only) ──────────────────────────────
export function useLearners() {
  return useQuery({
    queryKey: ['learn', 'learners'],
    queryFn: () => withCopy('learners', () => get<{ learners: Learner[]; suggestions: LearnerSuggestion[] }>(`${base()}/learners`)),
  })
}
export const addLearner = (body: { name: string; avatar?: string | null; birthYear?: number | null; studentId?: string | null }) => post<Learner>(`${base()}/learners`, body)
export const updateLearner = async (id: string, body: { name?: string; avatar?: string | null; birthYear?: number | null }) => (await api.patch(`${base()}/learners/${id}`, body)).data.data as Learner
export const removeLearner = async (id: string) => (await api.delete(`${base()}/learners/${id}`)).data.data

// ── Lessons ──────────────────────────────────────────────
export function useCatalog(learnerId: string | null | undefined, track: 'KIDS' | 'STUDENT' = 'KIDS') {
  return useQuery({
    queryKey: ['learn', 'catalog', learnerId, track],
    enabled: !!learnerId,
    queryFn: async () => {
      const catalog = await withCopy(`catalog:${learnerId}:${track}`, () => get<Catalog>(`${base()}/catalog`, { track, learnerId }))
      // Lessons finished offline and not uploaded yet still count on this phone.
      return applyPending(catalog, await pendingFor(catalog.learner.id))
    },
  })
}

/** A lesson to play: from the server (and saved for offline), or the saved copy when offline. */
export async function loadLesson(id: string, learnerId: string): Promise<PlayableLesson> {
  try {
    const lesson = await get<PlayableLesson>(`${base()}/lessons/${id}`, { learnerId })
    // The saved copy uses downloaded sound files when they're ready.
    const saved = await offlineLesson(id)
    void saveLessonForOffline(lesson)
    return saved && saved.version === lesson.version ? saved : lesson
  } catch (e) {
    if (isOffline(e)) {
      const saved = await offlineLesson(id)
      if (saved) return saved
      throw new Error("This lesson isn't saved on this phone yet. Connect to the internet to open it.")
    }
    throw e
  }
}

/** Save the next lessons so they can be played offline (called when a map opens). */
export async function prefetchLessons(ids: string[], learnerId: string) {
  for (const id of ids) {
    if (await offlineLesson(id)) continue
    try {
      const lesson = await get<PlayableLesson>(`${base()}/lessons/${id}`, { learnerId })
      await saveLessonForOffline(lesson)
    } catch {
      return // offline or not allowed: try again next time
    }
  }
}

export const sendAttempts = (learnerId: string, attempts: Attempt[]) => post<{ saved: string[]; skipped: string[] }>(`${base()}/attempts`, { learnerId, attempts })

export function useRefreshLearn() {
  const qc = useQueryClient()
  // Not the open lesson: reloading it would restart the player.
  return useCallback(() => Promise.all([qc.invalidateQueries({ queryKey: ['learn', 'catalog'] }), qc.invalidateQueries({ queryKey: ['learn', 'learners'] })]), [qc])
}

/** Every lesson in a world, in order (a world can have more than one course). */
export const lessonsInWorld = (catalog: Catalog | undefined, world: string) =>
  (catalog?.courses ?? []).filter((c) => c.world === world).flatMap((c) => c.units.flatMap((u) => u.lessons))

// ── Plans and reports (parent screens) ──────────────────────
export type PlanTrack = 'KIDS' | 'STUDENT'
export type PlanPeriod = 'MONTH' | 'TERM'
export interface PlansOverview {
  prices: Record<PlanTrack, { onSale: boolean; MONTH: number; TERM: number }> & { familyDiscountPercent: number; days: Record<PlanPeriod, number> }
  free: { kidsLessonsPerWorld: number; kidsStorybooks: number; studentLessonsPerSubject: number }
  learners: { id: string; name: string; avatar: string | null; fromSchool: boolean; until: Record<PlanTrack, string | null> }[]
  history: { reference: string; track: PlanTrack; period: PlanPeriod; amount: number; children: string[]; status: 'PENDING' | 'SUCCESSFUL' | 'REJECTED'; date: string }[]
}
export interface PlanQuote {
  track: PlanTrack
  period: PlanPeriod
  items: { learnerId: string; name: string; price: number }[]
  total: number
  days: number
  discountPercent: number
}
export interface PlanChoice {
  track: PlanTrack
  period: PlanPeriod
  learnerIds: string[]
}
export interface PaymentCheck {
  status: 'SUCCESSFUL' | 'PENDING' | 'FAILED'
  message: string
}
export interface LearnReport {
  learner: { id: string; name: string; avatar: string | null }
  totals: { stars: number; lessons: number; streak: number; stickers: number; allStickers: number }
  plan: Record<PlanTrack, string | null>
  week: { lessonsPlayed: number; newLessonsCompleted: number; minutes: number; starsEarned: number; daysActive: number; recent: { title: string; stars: number; at: string }[] }
  courses: { id: string; title: string; completed: number; total: number; stars: number }[]
  needsPractice: { skill: string; misses: number }[]
}

export function usePlans() {
  return useQuery({ queryKey: ['learn', 'plans'], queryFn: () => get<PlansOverview>('/guardian/learning/plans') })
}
export const quotePlan = (c: PlanChoice) => post<PlanQuote>('/guardian/learning/plans/quote', c)
export const payPlan = (c: PlanChoice & { callbackUrl?: string }) => post<{ free: boolean; reference: string | null; amount: number; authorizationUrl: string | null }>('/guardian/learning/plans/pay', c)
export const checkPayment = (reference: string) => post<PaymentCheck>('/guardian/learning/plans/verify', { reference })
export function useReport(learnerId: string | null | undefined) {
  return useQuery({ queryKey: ['learn', 'report', learnerId], enabled: !!learnerId, queryFn: () => get<LearnReport>(`${base()}/report`, { learnerId }) })
}
