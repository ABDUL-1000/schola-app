import AsyncStorage from '@react-native-async-storage/async-storage'
import NetInfo from '@react-native-community/netinfo'
import { Directory, File, Paths } from 'expo-file-system'
import type { Attempt, Catalog } from './api'
import { starsFor } from './engine'
import type { PlayableLesson, Step } from './engine'

/**
 * Kids mode works with no internet (app only, not the website):
 *  - the children list, maps and lessons already opened are kept on the phone;
 *  - a lesson's voice and pictures are downloaded, so it plays the same offline;
 *  - finished lessons wait in a queue and are uploaded when the internet is back
 *    (each has its own id, so the server never counts one twice).
 */

const KEY = 'learn:'

export async function keepCopy(key: string, value: unknown) {
  try {
    await AsyncStorage.setItem(KEY + key, JSON.stringify(value))
  } catch {
    // Storage full: offline copies are a bonus, never a reason to fail.
  }
}
export async function cached<T>(key: string): Promise<T | null> {
  try {
    const raw = await AsyncStorage.getItem(KEY + key)
    return raw ? (JSON.parse(raw) as T) : null
  } catch {
    return null
  }
}

// ── Saved lessons ────────────────────────────────────────
const files = () => new Directory(Paths.document, 'learn')

/** A short, stable file name for a link (the link itself can be long). */
function nameFor(url: string) {
  let h = 5381
  for (let i = 0; i < url.length; i++) h = ((h << 5) + h + url.charCodeAt(i)) | 0
  const ext = url.split('?')[0].match(/\.(mp3|wav|ogg|m4a|png|jpe?g|webp|gif|svg)$/i)?.[0] ?? ''
  return `${(h >>> 0).toString(36)}-${url.length.toString(36)}${ext}`
}

/** Download once; afterwards the phone's copy is used. Returns the local file link. */
async function download(url: string): Promise<string> {
  if (!/^https?:/.test(url)) return url
  const dir = files()
  if (!dir.exists) dir.create({ intermediates: true, idempotent: true })
  const file = new File(dir, nameFor(url))
  if (file.exists) return file.uri
  const out = await File.downloadFileAsync(url, file)
  return out.uri
}

/** Every picture link in the steps. */
function picturesIn(steps: Step[]) {
  const out = new Set<string>()
  for (const s of steps) {
    if ('image' in s && s.image) out.add(s.image)
    if (s.type === 'choose') s.choices.forEach((c) => c.image && out.add(c.image))
  }
  return [...out].filter((u) => /^https?:/.test(u))
}

const swap = (u: string | undefined, map: Map<string, string>) => (u ? (map.get(u) ?? u) : u)

/** Keep a lesson on the phone, with its sounds and pictures. A failed download keeps the web link. */
export async function saveLessonForOffline(lesson: PlayableLesson) {
  const links = new Map<string, string>()
  const all = [...new Set([...Object.values(lesson.audio), ...picturesIn(lesson.steps)])]
  for (const url of all) {
    try {
      links.set(url, await download(url))
    } catch {
      // Keep the web link; it works when online and the guide falls back to the phone's voice.
    }
  }
  const audio = Object.fromEntries(Object.entries(lesson.audio).map(([t, u]) => [t, links.get(u) ?? u]))
  const steps = lesson.steps.map((s) => {
    const c = { ...s } as Step & { image?: string }
    if ('image' in c && c.image) c.image = swap(c.image, links)
    if (c.type === 'choose') c.choices = c.choices.map((ch) => ({ ...ch, image: swap(ch.image, links) }))
    return c as Step
  })
  await keepCopy(`lesson:${lesson.id}`, { ...lesson, audio, steps })
}

export const offlineLesson = (id: string) => cached<PlayableLesson>(`lesson:${id}`)

// ── Results waiting to upload ────────────────────────────
interface Waiting {
  learnerId: string
  attempt: Attempt
}
const QUEUE = 'queue'

async function queue(): Promise<Waiting[]> {
  return (await cached<Waiting[]>(QUEUE)) ?? []
}
export async function queueAttempt(learnerId: string, attempt: Attempt) {
  await keepCopy(QUEUE, [...(await queue()), { learnerId, attempt }])
}
export async function pendingFor(learnerId: string) {
  return (await queue()).filter((w) => w.learnerId === learnerId).map((w) => w.attempt)
}

let flushing: Promise<number> | null = null
/**
 * Upload what's waiting. Returns how many were uploaded. Results the server turns down
 * (e.g. a child no longer on this account) are dropped so the queue never gets stuck.
 */
export function flushQueue(send: (learnerId: string, attempts: Attempt[]) => Promise<{ saved: string[]; skipped: string[] }>): Promise<number> {
  if (flushing) return flushing
  flushing = (async () => {
    const waiting = await queue()
    if (!waiting.length) return 0
    const done = new Set<string>()
    const byLearner = new Map<string, Attempt[]>()
    waiting.forEach((w) => byLearner.set(w.learnerId, [...(byLearner.get(w.learnerId) ?? []), w.attempt]))
    for (const [learnerId, attempts] of byLearner) {
      for (let i = 0; i < attempts.length; i += 100) {
        const chunk = attempts.slice(i, i + 100)
        try {
          const r = await send(learnerId, chunk)
          ;[...r.saved, ...r.skipped].forEach((id) => done.add(id))
        } catch (e) {
          const status = (e as { statusCode?: number }).statusCode ?? 0
          if (status >= 400 && status < 500 && status !== 401 && status !== 408 && status !== 429) chunk.forEach((a) => done.add(a.clientId))
        }
      }
    }
    // Re-read: a lesson may have finished while uploading.
    await keepCopy(QUEUE, (await queue()).filter((w) => !done.has(w.attempt.clientId)))
    return done.size
  })().finally(() => {
    flushing = null
  })
  return flushing
}

/** Upload whenever the internet comes back. Returns a function to stop listening. */
export function syncWhenOnline(send: Parameters<typeof flushQueue>[0], onUploaded: () => void) {
  return NetInfo.addEventListener((s) => {
    if (s.isConnected && s.isInternetReachable !== false) {
      void flushQueue(send).then((n) => n > 0 && onUploaded())
    }
  })
}

/**
 * Show lessons finished offline on the map straight away: done with their stars,
 * and the next one opened (Kids lessons open one after another).
 */
export function applyPending(catalog: Catalog, pending: Attempt[]): Catalog {
  if (!pending.length) return catalog
  const best = new Map<string, number>()
  pending.forEach((a) => best.set(a.lessonId, Math.max(best.get(a.lessonId) ?? 0, a.score)))
  let extraStars = 0
  let extraLessons = 0
  const courses = catalog.courses.map((c) => {
    let previousPassed = true
    let completed = 0
    const units = c.units.map((u) => ({
      ...u,
      lessons: u.lessons.map((l) => {
        const score = best.get(l.id)
        const stars = score !== undefined ? Math.max(l.stars, starsFor(score)) : l.stars
        const passed = l.state === 'done' || stars >= 1
        if (score !== undefined) {
          extraStars += stars - l.stars
          if (passed && l.state !== 'done') extraLessons++
        }
        const open = catalog.track === 'STUDENT' || previousPassed
        previousPassed = passed
        if (passed) completed++
        return { ...l, stars, bestScore: Math.max(l.bestScore, score ?? 0), state: passed ? ('done' as const) : open ? ('open' as const) : ('locked' as const) }
      }),
    }))
    return { ...c, units, completed }
  })
  const stars = catalog.rewards.stars + extraStars
  return { ...catalog, courses, rewards: { ...catalog.rewards, stars, coins: stars * 10, lessons: catalog.rewards.lessons + extraLessons, playedToday: true } }
}

/** Forget everything Kids mode saved on this phone (on sign-out, so the next account starts clean). */
export async function clearOffline() {
  try {
    const keys = (await AsyncStorage.getAllKeys()).filter((k) => k.startsWith(KEY))
    if (keys.length) await AsyncStorage.multiRemove(keys)
  } catch {
    // nothing saved
  }
  try {
    const dir = files()
    if (dir.exists) dir.delete()
  } catch {
    // already gone
  }
}
