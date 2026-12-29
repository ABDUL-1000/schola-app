import { useQuery } from '@tanstack/react-query'
import { api, get, post } from '@/core/api'
import { getCached } from '@/core/offline-cache'

/** CBT practice for students: same endpoints as the student website's Practice page. */
export type PracticeKind = 'QUIZ' | 'PAST' | 'AI'
export type ExamBody = 'WAEC' | 'NECO' | 'BECE' | 'JAMB_UTME' | 'POST_UTME'
export type Mode = 'EXAM' | 'PRACTICE'

export interface TeacherQuiz {
  id: string
  title: string
  description: string | null
  subject: string
  teacher: string
  minutes: number | null
  questions: number
  hasWritten: boolean
  needsPasscode: boolean
  attempted: boolean
  resultsReleased: boolean
  plays: number
  bestScore: number | null
}
export interface Bank {
  examBody: ExamBody
  label: string
  total: number
  secondsPerQuestion: number
  subjects: { subject: string; count: number; years: number[] }[]
}
export interface Hub {
  quizzes: TeacherQuiz[]
  banks: Bank[]
  ai: { available: boolean; blocked: string | null; limit: number; usedToday: number; remaining: number; maxQuestions: number; subjects: string[]; classLevel: string }
  stats: { sessions: number; questions: number; correct: number; accuracy: number; xp: number; best: number; streakDays: number }
  unfinished: { id: string; kind: PracticeKind; examBody: ExamBody | null; title: string; total: number; createdAt: string }[]
  recent: { id: string; kind: PracticeKind; examBody: ExamBody | null; title: string; subject: string; score: number | null; total: number; percent: number; submittedAt: string; mode: Mode }[]
}
export interface Option {
  key: string
  text: string
}
interface Base {
  id: string
  kind: PracticeKind
  examBody: ExamBody | null
  examLabel: string | null
  title: string
  subject: string
  year: number | null
  mode: Mode
  total: number
  timeLimitSec: number | null
}
export interface Question {
  id: string
  text: string
  options: Option[]
  imageUrl: string | null
  year: number | null
  checked?: boolean
  picked?: string | null
  answer?: string
  correct?: boolean
  solution?: string | null
}
export interface LiveSession extends Base {
  finished: false
  remainingSec: number | null
  /** Whether the on-screen calculator may be used (older servers leave it out). */
  allowCalculator?: boolean
  picked: Record<string, string>
  questions: Question[]
}
export interface FinishedSession extends Base {
  finished: true
  reveal: boolean
  score: number | null
  percent: number | null
  answered: number
  skipped: number
  durationSec: number | null
  questions: Question[]
}
export type Session = LiveSession | FinishedSession
export interface StartBody {
  kind: PracticeKind
  examBody?: ExamBody
  examId?: string
  passcode?: string
  subject?: string
  topic?: string
  year?: number
  count?: number
  mode?: Mode
  difficulty?: 'easy' | 'medium' | 'hard'
}

export const useHub = () => useQuery({ queryKey: ['practice', 'hub'], queryFn: () => getCached<Hub>('/student/practice/hub') })
export const useSession = (id: string) =>
  useQuery({ queryKey: ['practice', 'session', id], queryFn: () => get<Session>(`/student/practice/sessions/${id}`), staleTime: Infinity, refetchOnWindowFocus: false })

export const startPractice = (b: StartBody) => post<LiveSession>('/student/practice/sessions', b)
export const checkAnswer = (id: string, questionId: string, answer: string) =>
  post<{ answer: string; correct: boolean; solution: string | null }>(`/student/practice/sessions/${id}/check`, { questionId, answer })
export const saveAnswers = (id: string, answers: Record<string, string>) => api.put(`/student/practice/sessions/${id}/answers`, { answers })
export const submitPractice = (id: string, answers: Record<string, string>) => post<FinishedSession>(`/student/practice/sessions/${id}/submit`, { answers })
export const explainQuestion = (id: string, questionId: string) => post<{ solution: string; source: string }>(`/student/practice/sessions/${id}/explain`, { questionId })

/** Why the server refused (e.g. 'PASSCODE'). */
export const errorReason = (e: unknown) => {
  const d = (e as { response?: { data?: { reason?: string; data?: { reason?: string } } } } | null)?.response?.data
  return d?.data?.reason ?? d?.reason
}
export const examLabel = (b: ExamBody | null | undefined) => (b ? ({ WAEC: 'WAEC', NECO: 'NECO', BECE: 'BECE', JAMB_UTME: 'JAMB', POST_UTME: 'Post-UTME' } as const)[b] : '')
export const clock = (sec: number) => {
  const s = Math.max(0, Math.round(sec))
  const h = Math.floor(s / 3600)
  const m = Math.floor((s % 3600) / 60)
  const r = String(s % 60).padStart(2, '0')
  return h ? `${h}:${String(m).padStart(2, '0')}:${r}` : `${m}:${r}`
}
export const minutes = (sec: number) => {
  const m = Math.max(1, Math.round(sec / 60))
  return m < 60 ? `${m} min` : `${Math.floor(m / 60)}h${m % 60 ? ` ${m % 60}m` : ''}`
}
