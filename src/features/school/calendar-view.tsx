import { useMemo, useState } from 'react'
import { Pressable, View } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { Card, Txt, useColors } from '@/core/ui'
import { radius, space } from '@/core/theme'

import { tr } from '@/core/i18n'

/**
 * The school calendar on the phone: a month of days with coloured dots, the
 * picked day's entries and the month's list. Term dates, holidays and events.
 * The same file is used in the staff app and the student/parent app.
 */

export type CalendarItem = {
  id: string
  source: 'TERM' | 'HOLIDAY' | 'EVENT' | 'EXAM_TIMETABLE'
  kind: string
  title: string
  description: string | null
  startDate: string
  endDate: string
  startTime: string | null
  endTime: string | null
  audience: string | null
  classIds: string[]
  estimated?: boolean
  removed?: boolean
}

export const KIND_LABEL: Record<string, string> = {
  TERM_START: 'Term begins',
  TERM_END: 'Term ends',
  PUBLIC: 'Public holiday',
  MIDTERM: 'Mid-term break',
  CLOSURE: 'School closed',
  EVENT: 'Event',
  EXAM: 'Exams',
  TEST: 'Tests',
  MEETING: 'Meeting',
  PTA: 'PTA meeting',
  SPORTS: 'Sports',
  CULTURAL: 'Cultural day',
  RESUMPTION: 'Resumption',
  OTHER: 'Other',
}

const AUDIENCE_LABEL: Record<string, string> = { STAFF: 'Staff only', STUDENTS: 'Students & parents', PARENTS: 'Parents only' }

const KIND_COLOR: Record<string, string> = {
  TERM_START: '#10b981',
  TERM_END: '#047857',
  PUBLIC: '#ef4444',
  MIDTERM: '#fb7185',
  CLOSURE: '#b91c1c',
  EXAM: '#8b5cf6',
  TEST: '#c084fc',
  MEETING: '#3b82f6',
  PTA: '#f59e0b',
  SPORTS: '#f97316',
  CULTURAL: '#ec4899',
  RESUMPTION: '#14b8a6',
  EVENT: '#0ea5e9',
  OTHER: '#64748b',
}
const colorOf = (i: CalendarItem) => KIND_COLOR[i.kind] ?? '#0ea5e9'

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']

const pad = (n: number) => String(n).padStart(2, '0')
const keyOf = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
const fromKey = (k: string) => new Date(Number(k.slice(0, 4)), Number(k.slice(5, 7)) - 1, Number(k.slice(8, 10)))
const addDays = (d: Date, n: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n)

/** The days shown for a month (Monday of the first week to Sunday of the last), as a fetch range. */
export function gridRange(month: Date) {
  const first = new Date(month.getFullYear(), month.getMonth(), 1)
  const last = new Date(month.getFullYear(), month.getMonth() + 1, 0)
  const start = addDays(first, -((first.getDay() + 6) % 7))
  const end = addDays(last, 6 - ((last.getDay() + 6) % 7))
  return { start, end, from: keyOf(start), to: keyOf(end) }
}

const shortDate = (k: string) => {
  const d = fromKey(k)
  return `${d.getDate()} ${tr(MONTHS[d.getMonth()]).slice(0, 3)}`
}

export function CalendarView({ month, onMonthChange, items, loading }: { month: Date; onMonthChange: (m: Date) => void; items: CalendarItem[]; loading?: boolean }) {
  const c = useColors()
  const today = keyOf(new Date())
  const [picked, setPicked] = useState<string | null>(null)
  const { start, from, to } = gridRange(month)
  const sameMonth = (k: string) => fromKey(k).getMonth() === month.getMonth() && fromKey(k).getFullYear() === month.getFullYear()
  const selected = picked && sameMonth(picked) ? picked : sameMonth(today) ? today : keyOf(new Date(month.getFullYear(), month.getMonth(), 1))

  const shown = useMemo(() => items.filter((i) => !i.removed), [items])
  const byDay = useMemo(() => {
    const map = new Map<string, CalendarItem[]>()
    for (const it of shown) {
      let d = fromKey(it.startDate < from ? from : it.startDate)
      const last = it.endDate > to ? to : it.endDate
      while (keyOf(d) <= last) {
        const k = keyOf(d)
        map.set(k, [...(map.get(k) ?? []), it])
        d = addDays(d, 1)
      }
    }
    return map
  }, [shown, from, to])

  const days: Date[] = []
  for (let d = start; keyOf(d) <= to; d = addDays(d, 1)) days.push(d)

  const monthFirst = keyOf(new Date(month.getFullYear(), month.getMonth(), 1))
  const monthLast = keyOf(new Date(month.getFullYear(), month.getMonth() + 1, 0))
  const monthItems = shown.filter((i) => i.endDate >= monthFirst && i.startDate <= monthLast)
  const dayItems = byDay.get(selected) ?? []
  const legend = [...new Set(monthItems.map((i) => i.kind))]
  const move = (n: number) => onMonthChange(new Date(month.getFullYear(), month.getMonth() + n, 1))
  const sel = fromKey(selected)

  return (
    <View style={{ gap: space(3) }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <Pressable onPress={() => move(-1)} hitSlop={10} accessibilityLabel={tr('Previous month')} style={{ padding: space(2) }}>
          <Ionicons name="chevron-back" size={22} color={c.text} />
        </Pressable>
        <Pressable onPress={() => { onMonthChange(new Date()); setPicked(today) }}>
          <Txt variant="title" weight="bold">
            {tr(MONTHS[month.getMonth()])} {month.getFullYear()}
          </Txt>
        </Pressable>
        <Pressable onPress={() => move(1)} hitSlop={10} accessibilityLabel={tr('Next month')} style={{ padding: space(2) }}>
          <Ionicons name="chevron-forward" size={22} color={c.text} />
        </Pressable>
      </View>

      <View style={{ backgroundColor: c.card, borderRadius: radius.lg, borderWidth: 1, borderColor: c.border, overflow: 'hidden', opacity: loading ? 0.5 : 1 }}>
        <View style={{ flexDirection: 'row', borderBottomWidth: 1, borderColor: c.border }}>
          {WEEKDAYS.map((w) => (
            <View key={w} style={{ width: `${100 / 7}%`, paddingVertical: space(1.5), alignItems: 'center' }}>
              <Txt variant="small" tone="muted" weight="semibold">{tr(w)}</Txt>
            </View>
          ))}
        </View>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
          {days.map((d) => {
            const k = keyOf(d)
            const list = byDay.get(k) ?? []
            const inMonth = sameMonth(k)
            const isSel = k === selected
            const isToday = k === today
            const closed = list.some((i) => i.source === 'HOLIDAY') || d.getDay() === 0 || d.getDay() === 6
            return (
              <Pressable
                key={k}
                onPress={() => setPicked(k)}
                style={{
                  width: `${100 / 7}%`,
                  height: 50,
                  alignItems: 'center',
                  paddingTop: space(1),
                  gap: 3,
                  backgroundColor: isSel ? c.primarySoft : closed && inMonth ? 'rgba(239,68,68,0.05)' : 'transparent',
                }}
              >
                <View style={{ width: 26, height: 26, borderRadius: 13, alignItems: 'center', justifyContent: 'center', backgroundColor: isToday ? c.primary : 'transparent' }}>
                  <Txt variant="small" weight={isToday || isSel ? 'bold' : 'regular'} style={{ color: isToday ? '#fff' : inMonth ? c.text : c.muted, opacity: inMonth ? 1 : 0.5 }}>
                    {d.getDate()}
                  </Txt>
                </View>
                <View style={{ flexDirection: 'row', gap: 2 }}>
                  {list.slice(0, 4).map((i) => (
                    <View key={i.id} style={{ width: 5, height: 5, borderRadius: 3, backgroundColor: colorOf(i) }} />
                  ))}
                </View>
              </Pressable>
            )
          })}
        </View>
      </View>

      {legend.length ? (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space(3) }}>
          {legend.map((k) => (
            <View key={k} style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
              <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: KIND_COLOR[k] ?? '#0ea5e9' }} />
              <Txt variant="small" tone="muted">{tr(KIND_LABEL[k] ?? k)}</Txt>
            </View>
          ))}
        </View>
      ) : null}

      <Card>
        <Txt weight="semibold">
          {sel.getDate()} {tr(MONTHS[sel.getMonth()])}
        </Txt>
        {dayItems.length === 0 ? <Txt tone="muted">{tr('Nothing on this day.')}</Txt> : dayItems.map((i) => <Row key={i.id} item={i} />)}
      </Card>

      <Card>
        <Txt weight="semibold">{tr('This month')}</Txt>
        {monthItems.length === 0 ? <Txt tone="muted">{tr('Nothing on the calendar this month.')}</Txt> : monthItems.map((i) => <Row key={i.id} item={i} withDate />)}
      </Card>
    </View>
  )
}

function Row({ item, withDate }: { item: CalendarItem; withDate?: boolean }) {
  const c = useColors()
  const date = item.endDate === item.startDate ? shortDate(item.startDate) : `${shortDate(item.startDate)} – ${shortDate(item.endDate)}`
  const time = item.startTime ? (item.endTime ? `${item.startTime} – ${item.endTime}` : item.startTime) : null
  const meta = [tr(KIND_LABEL[item.kind] ?? item.kind), withDate || item.endDate !== item.startDate ? date : null, time, item.estimated ? tr('date to be confirmed') : null]
    .filter(Boolean)
    .join(' · ')
  return (
    <View style={{ flexDirection: 'row', gap: space(2.5), paddingVertical: space(1.5), borderTopWidth: 1, borderColor: c.border }}>
      <View style={{ width: 4, borderRadius: 2, backgroundColor: colorOf(item) }} />
      <View style={{ flex: 1, gap: 2 }}>
        <Txt weight="medium">{item.title}</Txt>
        <Txt variant="small" tone="muted">{meta}</Txt>
        {item.audience && AUDIENCE_LABEL[item.audience] ? <Txt variant="small" tone="muted">{tr(AUDIENCE_LABEL[item.audience])}</Txt> : null}
        {!withDate && item.description ? <Txt variant="small">{item.description}</Txt> : null}
      </View>
    </View>
  )
}
