import { useQuery } from '@tanstack/react-query'
import { get, post } from '@/core/api'
import { getCached } from '@/core/offline-cache'

/**
 * School features in the app, for parents (about one linked child) and students (about
 * themselves). `who` says which: { child: id } for a parent, 'me' for a student.
 * Same endpoints as the parent and student websites.
 */
export type Who = { child: string } | 'me'

const childBase = (id: string) => `/guardian/students/${id}`
const key = (who: Who) => (who === 'me' ? 'me' : who.child)

// ── Overview and attendance (parents) ───────────────────────
export interface Overview {
  id: string
  fullname: string
  regNumber: string | null
  profileImage: string | null
  school: { schoolName: string; logo: string | null }
  class: { name: string } | null
  studentRemarks: { id: string; remark?: string; content?: string; createdAt: string; teacher: { fullname: string } | null }[]
  examAttempts: { id: string; score: number | null; totalScore?: number | null; submittedAt: string | null; exam: { title: string } }[]
}
export interface Attendance {
  term: { name: string; session: string | null } | null
  days: number
  counts: Record<'PRESENT' | 'ABSENT' | 'LATE' | 'EXCUSED', number>
  rate: number | null
  recent: { date: string; status: 'PRESENT' | 'ABSENT' | 'LATE' | 'EXCUSED'; remark: string | null }[]
  /** Counted on school days only (weekends and holidays left out). Older servers don't send it. */
  summary?: AttendanceSummary | null
}
/** A student's attendance this term, week by week (the student's own screen uses it directly). */
export interface AttendanceSummary {
  term: { name: string; session: string | null } | null
  sessionsPerDay: number
  daysOpen: number
  timesOpened: number
  timesMarked: number
  timesPresent: number
  timesAbsent: number
  percent: number | null
  weeks: { label: string; from: string; to: string; daysOpen: number; present: number; absent: number; marks: number; percent: number | null }[]
  upcomingHolidays: { name: string; startDate: string; endDate: string }[]
}
export interface QuizPerformance {
  quizzes?: { id: string; title: string; subject?: string | null; percent?: number | null; score?: number | null; total?: number | null; released?: boolean; submittedAt?: string | null }[]
}

export const useOverview = (child: string) => useQuery({ queryKey: ['school', child, 'overview'], queryFn: () => getCached<Overview>(`${childBase(child)}/overview`) })
export const useAttendance = (child: string) => useQuery({ queryKey: ['school', child, 'attendance'], queryFn: () => getCached<Attendance>(`${childBase(child)}/attendance`) })
/** The signed-in student's own attendance this term. */
export const useMyAttendance = (enabled = true) => useQuery({ queryKey: ['school', 'me', 'attendance'], queryFn: () => getCached<AttendanceSummary>('/student/attendance'), enabled })

// ── School fees (parents) ───────────────────────────────────
export interface Bill {
  id: string
  title: string
  description: string | null
  items: { name?: string; title?: string; amount?: number }[] | null
  totalBilled: number
  totalPaid: number
  outstandingBalance: number
  dueDate: string | null
  status: string
  isOverdue: boolean
  daysOverdue: number
  warningNotice: string | null
  recentPayments: { id: string; receiptNumber: string | null; amount: number; paymentMethod: string; paymentDate: string; status: string; transactionRef: string | null }[]
}
export interface FeeQuote {
  fee: number
  charges: number
  total: number
  chargeBearer: 'PARENT' | 'SCHOOL'
}

export const useBills = (child: string) =>
  useQuery({ queryKey: ['school', child, 'bills'], queryFn: () => getCached<Bill[]>(`${childBase(child)}/finance/bills`), refetchInterval: 30_000 })
export const quoteFee = (child: string, billId: string, amount: number) => post<FeeQuote>(`${childBase(child)}/finance/quote`, { billId, amount })
export const payFee = (child: string, billId: string, amount: number, callbackUrl: string) =>
  post<{ reference: string; authorizationUrl: string; receiptNumber: string | null }>(`${childBase(child)}/finance/pay-online`, { billId, amount, callbackUrl })
export const verifyFee = (child: string, reference: string) => get<{ status: 'SUCCESSFUL' | 'PENDING' | 'FAILED'; message: string }>(`${childBase(child)}/finance/verify/${encodeURIComponent(reference)}`)

// ── Results ─────────────────────────────────────────────────
export interface TermResult {
  termId: string
  termName: string
  isPublished: boolean
  overallPercentage: number | null
  overallGrade: string | null
  classPositionFormatted: string | null
}
export interface ResultSession {
  sessionId: string
  sessionName: string
  isCurrent: boolean
  terms: TermResult[]
}
export type Slot = 'ca1' | 'ca2' | 'ca3' | 'assignment' | 'exam'
export interface ReportCard {
  school: { schoolName: string; logo: string | null; address: string | null; city: string | null; state: string | null; phone: string | null; email: string | null; language?: string | null }
  student: { fullname: string; regNumber: string | null; gender: string | null; className: string; profileImage: string | null }
  term: { name: string; sessionName: string }
  reportColumns: { slot: Slot; name: string; maxScore: number }[]
  reportSheet: {
    totalScoreObtained: number | string
    totalScoreObtainable: number | string
    overallPercentage: number | string
    overallGrade: string | null
    classPositionFormatted: string | null
    totalStudentsInClass: number | null
    timesSchoolOpened: number | null
    timesPresent: number | null
    formTeacherRemark: string | null
    principalRemark: string | null
    nextTermBegins: string | null
  }
  subjects: {
    id: string
    subjectName: string
    ca1Score: number
    ca2Score: number
    ca3Score: number
    assignmentScore: number
    caTotal: number
    examTotal: number
    totalScore: number
    grade: string
    subjectPositionFormatted: string | null
    teacherRemark: string
  }[]
}

export const useResultHistory = (who: Who) =>
  useQuery({
    queryKey: ['school', key(who), 'results'],
    queryFn: async () => (await getCached<ResultSession[] | null>(who === 'me' ? '/student/report-sheets/history' : `${childBase(who.child)}/report-sheets`)) ?? [],
  })
export const useReportCard = (who: Who, termId: string | null) =>
  useQuery({
    queryKey: ['school', key(who), 'report', termId],
    enabled: !!termId,
    queryFn: () => getCached<ReportCard>(who === 'me' ? `/student/report-sheets/${termId}` : `${childBase(who.child)}/report-sheets/${termId}`),
  })

// ── ID card ─────────────────────────────────────────────────
export interface IdCard {
  school: { schoolName: string; logo: string | null; address: string | null; city?: string | null; state?: string | null; phone?: string | null; email?: string | null; initials: string }
  session: { name: string; endDate: string | null } | null
  template: { primaryColor?: string; accentColor?: string; motto?: string; studentTitle?: string; validUntil?: string | null; returnNote?: string; signatoryTitle?: string; signatureUrl?: string | null; fields?: { qr?: boolean } } | null
  /** verifyBase + person.verifyCode = the link in the card's QR code. */
  verifyBase?: string
  person: {
    fullname: string
    photo: string | null
    idNumber: string
    className: string | null
    department: string | null
    gender: string | null
    bloodGroup: string | null
    dateOfBirth: string | null
    emergencyName: string | null
    emergencyPhone: string | null
    branch: string | null
    locked: boolean
    verifyCode?: string
  }
  message: string | null
}

/** The link the card's QR code opens: scanning it shows the school's page confirming the card (null if hidden or not sent). */
export const idCardVerifyUrl = (c: IdCard) =>
  c.template?.fields?.qr !== false && c.verifyBase && c.person.verifyCode ? c.verifyBase + c.person.verifyCode : null
export const useIdCard = (who: Who) =>
  useQuery({ queryKey: ['school', key(who), 'id-card'], queryFn: () => getCached<IdCard>(who === 'me' ? '/student/id-card' : `${childBase(who.child)}/id-card`) })

// ── Account ─────────────────────────────────────────────────
export const linkChild = (linkCode: string, relationship?: string) => post<{ id?: string }>('/guardian/students/link', { linkCode: linkCode.trim(), relationship: relationship || undefined })
