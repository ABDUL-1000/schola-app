import { View } from 'react-native'
import { router } from 'expo-router'
import { Ionicons } from '@expo/vector-icons'
import { useQuery } from '@tanstack/react-query'
import { errorText, get } from '@/core/api'
import { Card, Empty, Loading, Notice, PageHeader, Screen, Txt, useColors } from '@/core/ui'
import { radius, space } from '@/core/theme'
import type { Who } from './api'

import { tr } from '@/core/i18n'

interface Paper {
  id: string
  date: string
  startTime: string
  endTime: string
  subject: string
  title: string
  room: string | null
  durationMinutes: number
}
interface Timetable {
  id: string
  title: string
  kind: 'EXAM' | 'TEST'
  startDate: string
  endDate: string
  papers: Paper[]
}

const localKey = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
const dayLabel = (d: string) => new Date(`${d}T12:00:00`).toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'short' })
const shortDay = (d: string) => new Date(`${d}T12:00:00`).toLocaleDateString(undefined, { day: 'numeric', month: 'short' })

/** Published exam and test timetables for the student, or for one child (parent). */
export function ExamTimetableScreen({ who, subtitle }: { who: Who; subtitle?: string }) {
  const c = useColors()
  const url = who === 'me' ? '/student/exam-timetable' : `/guardian/students/${who.child}/exam-timetable`
  const q = useQuery({
    queryKey: ['exam-timetable', who === 'me' ? 'me' : who.child],
    queryFn: () => get<{ timetables: Timetable[] }>(url),
  })
  const today = localKey()
  const list = q.data?.timetables ?? []

  return (
    <Screen refreshing={q.isRefetching} onRefresh={() => void q.refetch()}>
      <PageHeader title={tr('Exam timetable')} subtitle={subtitle} onBack={() => router.back()} />
      {q.error ? <Notice tone="danger" text={errorText(q.error, "Couldn't load the exam timetable")} /> : null}
      {q.isLoading ? (
        <Loading />
      ) : !list.length ? (
        <Empty title={tr('No exam timetable yet')} text={tr('It shows here when the school publishes it.')} icon={<Ionicons name="calendar-outline" size={28} color={c.muted} />} />
      ) : (
        list.map((t) => {
          const days = new Map<string, Paper[]>()
          for (const p of t.papers) days.set(p.date, [...(days.get(p.date) ?? []), p])
          const next = t.papers.find((p) => p.date >= today)
          return (
            <View key={t.id} style={{ gap: space(3), marginBottom: space(4) }}>
              <View>
                <Txt variant="subtitle" weight="bold">
                  {t.title}
                </Txt>
                <Txt variant="small" tone="muted">
                  {`${t.kind === 'EXAM' ? tr('Exams') : tr('Tests')} · ${shortDay(t.startDate)} – ${shortDay(t.endDate)} · ${tr('{{n}} papers', { n: t.papers.length })}`}
                </Txt>
              </View>
              {next ? (
                <View style={{ backgroundColor: c.primarySoft, borderRadius: radius.md, padding: space(3), gap: 2 }}>
                  <Txt variant="small" tone="primary" weight="semibold">
                    {next.date === today ? tr('Today') : tr('Next paper')}
                  </Txt>
                  <Txt weight="semibold">{next.subject}</Txt>
                  <Txt variant="small" tone="muted">
                    {`${dayLabel(next.date)} · ${next.startTime}–${next.endTime}${next.room ? ` · ${tr('Room: {{room}}', { room: next.room })}` : ''}`}
                  </Txt>
                </View>
              ) : null}
              {[...days.entries()].map(([day, papers]) => (
                <Card key={day} style={{ gap: space(2), opacity: day < today ? 0.6 : 1 }}>
                  <Txt weight="semibold" tone={day === today ? 'primary' : 'default'}>
                    {day === today ? `${dayLabel(day)} · ${tr('Today')}` : dayLabel(day)}
                  </Txt>
                  {papers.map((p) => (
                    <View key={p.id} style={{ flexDirection: 'row', alignItems: 'center', gap: space(3), paddingVertical: space(1.5), borderTopWidth: 1, borderTopColor: c.border }}>
                      <View style={{ width: 92 }}>
                        <Txt variant="small" tone="muted">
                          {`${p.startTime}–${p.endTime}`}
                        </Txt>
                      </View>
                      <View style={{ flex: 1 }}>
                        <Txt weight="medium">{p.subject}</Txt>
                        <Txt variant="small" tone="muted">
                          {tr('{{n}} min', { n: p.durationMinutes })}
                          {p.room ? ` · ${tr('Room: {{room}}', { room: p.room })}` : ''}
                        </Txt>
                      </View>
                    </View>
                  ))}
                </Card>
              ))}
            </View>
          )
        })
      )}
    </Screen>
  )
}
