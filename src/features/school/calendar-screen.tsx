import { useState } from 'react'
import { router } from 'expo-router'
import { useQuery } from '@tanstack/react-query'
import { errorText, get } from '@/core/api'
import { Notice, PageHeader, Screen } from '@/core/ui'
import { CalendarView, gridRange } from './calendar-view'
import type { CalendarItem } from './calendar-view'
import type { Who } from './api'

import { tr } from '@/core/i18n'

/** The school calendar for the student, or for one child (parent). */
export function CalendarScreen({ who, subtitle }: { who: Who; subtitle?: string }) {
  const [month, setMonth] = useState(() => new Date())
  const { from, to } = gridRange(month)
  const url = who === 'me' ? '/student/calendar' : `/guardian/students/${who.child}/calendar`
  const q = useQuery({
    queryKey: ['calendar', who === 'me' ? 'me' : who.child, from, to],
    queryFn: () => get<{ items: CalendarItem[] }>(url, { from, to }),
    placeholderData: (prev) => prev,
  })
  return (
    <Screen refreshing={q.isRefetching} onRefresh={() => void q.refetch()}>
      <PageHeader title={tr('School calendar')} subtitle={subtitle} onBack={() => router.back()} />
      {q.error ? <Notice tone="danger" text={errorText(q.error, "Couldn't load the calendar")} /> : null}
      <CalendarView month={month} onMonthChange={setMonth} items={q.data?.items ?? []} loading={q.isFetching && !q.isRefetching} />
    </Screen>
  )
}
