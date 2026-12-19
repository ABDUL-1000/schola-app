import { View } from 'react-native'
import { Txt, useColors } from '@/core/ui'
import { radius, space } from '@/core/theme'
import type { AttendanceSummary } from './api'

import { tr } from '@/core/i18n'
const day = (k: string) => new Date(`${k}T00:00:00Z`).toLocaleDateString(undefined, { day: 'numeric', month: 'short', timeZone: 'UTC' })

/** Times present out of times marked this term, then a bar per week, newest first, and holidays coming up. */
export function AttendanceWeeks({ summary, max = 6 }: { summary: AttendanceSummary; max?: number }) {
  const c = useColors()
  const tone = (p: number | null) => (p == null ? c.muted : p >= 90 ? c.success : p >= 75 ? c.warning : c.danger)
  const weeks = [...summary.weeks].filter((w) => w.marks).reverse().slice(0, max)
  return (
    <View style={{ gap: space(2) }}>
      <Txt variant="small" tone="muted">
        {tr('Present {{present}} of {{marked}} times marked · school opened {{opened}} times', { present: summary.timesPresent, marked: summary.timesMarked, opened: summary.timesOpened })}
      </Txt>
      {weeks.map((w) => (
        <View key={w.from} style={{ gap: 4 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: space(2) }}>
            <Txt variant="small">
              {tr(w.label.replace(/\d+/g, '{{n}}'), { n: w.label.match(/\d+/)?.[0] })} · {day(w.from)}–{day(w.to)}
            </Txt>
            <Txt variant="small" weight="semibold" style={{ color: tone(w.percent) }}>
              {w.present}/{w.marks} · {w.percent ?? 0}%
            </Txt>
          </View>
          <View style={{ height: 6, borderRadius: radius.pill, backgroundColor: c.appBg, overflow: 'hidden' }}>
            <View style={{ width: `${Math.min(100, w.percent ?? 0)}%`, height: 6, backgroundColor: tone(w.percent) }} />
          </View>
        </View>
      ))}
      {summary.upcomingHolidays.length ? (
        <Txt variant="small" tone="muted">
          {tr('Coming up: {{list}}', { list: summary.upcomingHolidays.slice(0, 2).map((h) => `${h.name} (${h.startDate === h.endDate ? day(h.startDate) : `${day(h.startDate)}–${day(h.endDate)}`})`).join(', ') })}
        </Txt>
      ) : null}
    </View>
  )
}
