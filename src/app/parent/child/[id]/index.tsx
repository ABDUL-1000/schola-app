import { View } from 'react-native'
import { router, useLocalSearchParams } from 'expo-router'
import { allows, useChildModules } from '@/features/school/modules'
import { Ionicons } from '@expo/vector-icons'
import { errorText } from '@/core/api'
import { Badge, Card, Loading, Notice, PageHeader, RowLink, Screen, Txt, naira, useColors } from '@/core/ui'
import { radius, space } from '@/core/theme'
import { Avatar } from '@/features/avatar'
import { childName, useChildren } from '@/features/parent/children'
import { useAttendance, useBills, useOverview, useResultHistory } from '@/features/school/api'
import { AttendanceWeeks } from '@/features/school/attendance-weeks'

import { tr } from '@/core/i18n'
const STATUS = { PRESENT: 'Present', LATE: 'Late', ABSENT: 'Absent', EXCUSED: 'Excused' } as const

/** One child: attendance, performance, and links to fees, results and the ID card. */
export default function ChildScreen() {
  const c = useColors()
  const { id, name: passedName } = useLocalSearchParams<{ id: string; name?: string }>()
  const children = useChildren()
  const child = children.data?.find((k) => k.id === id)
  const overview = useOverview(id)
  const attendance = useAttendance(id)
  const bills = useBills(id)
  const results = useResultHistory({ child: id })

  const name = child ? childName(child) : overview.data?.fullname || passedName || 'Your child'
  const owed = (bills.data ?? []).reduce((t, b) => t + Number(b.outstandingBalance || 0), 0)
  const latest = (results.data ?? []).flatMap((s) => [...s.terms].reverse().map((t) => ({ ...t, sessionName: s.sessionName }))).find((t) => t.isPublished)
  const dot = { PRESENT: c.success, LATE: c.warning, ABSENT: c.danger, EXCUSED: c.muted }
  const refresh = () => void Promise.all([overview.refetch(), attendance.refetch(), bills.refetch(), results.refetch()])
  const params = { id, name }
  // Things the child's school plan leaves out are hidden.
  const has = allows(useChildModules(id).data)

  return (
    <Screen refreshing={overview.isRefetching} onRefresh={refresh}>
      <PageHeader title={name} subtitle={[child?.placement ?? overview.data?.class?.name, child?.school?.schoolName ?? overview.data?.school.schoolName].filter(Boolean).join(' · ')} onBack={() => router.back()} right={<Avatar name={name} uri={child?.profileImage ?? overview.data?.profileImage ?? null} size={44} />} />

      {/* Attendance this term */}
      <Card style={{ gap: space(2.5) }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: space(2) }}>
          <Ionicons name="calendar-outline" size={20} color={c.primary} />
          <Txt weight="semibold" style={{ flex: 1 }}>
            {tr('Attendance')}
          </Txt>
          {attendance.data?.term ? (
            <Txt variant="small" tone="muted">
              {attendance.data.term.name}
            </Txt>
          ) : null}
        </View>
        {attendance.isLoading ? (
          <Loading />
        ) : attendance.error ? (
          <Notice tone="danger" text={errorText(attendance.error, "Couldn't load attendance")} />
        ) : !attendance.data?.days ? (
          <Txt tone="muted">{tr('No attendance marked yet this term.')}</Txt>
        ) : (
          <>
            <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: space(3) }}>
              <Txt variant="display" weight="semibold" style={{ color: (attendance.data.rate ?? 0) >= 80 ? c.success : c.warning }}>
                {attendance.data.rate ?? 0}%
              </Txt>
              <Txt tone="muted" style={{ paddingBottom: 6 }}>
                {tr('at school, {{days}} day{{value}} marked', { days: attendance.data.days, value: attendance.data.days === 1 ? '' : 's' })}
              </Txt>
            </View>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space(2) }}>
              {(Object.keys(STATUS) as (keyof typeof STATUS)[]).map((k) => (
                <View key={k} style={{ flexDirection: 'row', alignItems: 'center', gap: 6, paddingVertical: 4, paddingHorizontal: space(2.5), borderRadius: radius.pill, backgroundColor: c.appBg }}>
                  <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: dot[k] }} />
                  <Txt variant="small">
                    {STATUS[k]} {attendance.data!.counts[k] ?? 0}
                  </Txt>
                </View>
              ))}
            </View>
            {/* Last days, oldest first, so the newest is on the right. */}
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 5 }} accessibilityLabel={tr('Recent school days')}>
              {[...attendance.data.recent].reverse().map((d) => (
                <View key={d.date} accessibilityLabel={`${d.date}: ${STATUS[d.status]}`} style={{ width: 14, height: 14, borderRadius: 4, backgroundColor: dot[d.status] }} />
              ))}
            </View>
            {attendance.data.summary ? <AttendanceWeeks summary={attendance.data.summary} max={4} /> : null}
            {attendance.data.recent[0] ? (
              <Txt variant="small" tone="muted">
                {tr('Last marked {{toLocaleDateString}}: {{value}}{{value2}}', { toLocaleDateString: new Date(attendance.data.recent[0].date).toLocaleDateString('en-NG', { weekday: 'short', day: 'numeric', month: 'short' }), value: STATUS[attendance.data.recent[0].status], value2: attendance.data.recent[0].remark ? ` · ${attendance.data.recent[0].remark}` : '' })}
              </Txt>
            ) : null}
          </>
        )}
      </Card>

      {/* Performance */}
      <Card style={{ gap: space(2.5) }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: space(2) }}>
          <Ionicons name="trending-up-outline" size={20} color={c.primary} />
          <Txt weight="semibold" style={{ flex: 1 }}>
            {tr('Performance')}
          </Txt>
        </View>
        {results.isLoading || overview.isLoading ? (
          <Loading />
        ) : (
          <>
            {latest ? (
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: space(3) }}>
                <Txt variant="display" weight="semibold">
                  {latest.overallPercentage ?? '–'}%
                </Txt>
                <View style={{ flex: 1, gap: 2 }}>
                  <Txt weight="semibold">
                    {latest.termName}, {latest.sessionName}
                  </Txt>
                  <Txt variant="small" tone="muted">
                    {[latest.overallGrade && `Grade ${latest.overallGrade}`, latest.classPositionFormatted && `${latest.classPositionFormatted} in class`].filter(Boolean).join(' · ') || 'Latest report card'}
                  </Txt>
                </View>
              </View>
            ) : (
              <Txt tone="muted">{tr('No published report card yet.')}</Txt>
            )}
            {overview.data?.examAttempts?.length ? (
              <View style={{ gap: space(1.5) }}>
                <Txt variant="small" tone="muted" weight="semibold">
                  {tr('RECENT TESTS')}
                </Txt>
                {overview.data.examAttempts.slice(0, 4).map((a) => (
                  <View key={a.id} style={{ flexDirection: 'row', alignItems: 'center', gap: space(2) }}>
                    <Txt style={{ flex: 1 }} numberOfLines={1}>
                      {a.exam.title}
                    </Txt>
                    <Badge label={a.score == null ? tr('Pending') : a.totalScore ? `${a.score}/${a.totalScore}` : `${a.score}`} tone={a.score == null ? 'muted' : 'primary'} />
                  </View>
                ))}
              </View>
            ) : null}
            {overview.data?.studentRemarks?.length ? (
              <View style={{ gap: space(1.5) }}>
                <Txt variant="small" tone="muted" weight="semibold">
                  {tr('FROM THE TEACHERS')}
                </Txt>
                {overview.data.studentRemarks.slice(0, 3).map((r) => (
                  <View key={r.id} style={{ gap: 2, borderLeftWidth: 3, borderLeftColor: c.primary, paddingLeft: space(2.5) }}>
                    <Txt>{r.remark || r.content}</Txt>
                    <Txt variant="small" tone="muted">
                      {[r.teacher?.fullname, new Date(r.createdAt).toLocaleDateString('en-NG', { day: 'numeric', month: 'short' })].filter(Boolean).join(' · ')}
                    </Txt>
                  </View>
                ))}
              </View>
            ) : null}
          </>
        )}
      </Card>

      <RowLink
        icon="wallet-outline"
        title={tr('School fees')}
        text={bills.isLoading ? tr('Checking…') : owed > 0 ? tr('{{value}} still to pay. Pay online here.', { value: naira(owed) }) : tr('All paid up. See bills and receipts.')}
        tone={owed > 0 ? 'warning' : 'success'}
        onPress={() => router.push({ pathname: '/parent/child/[id]/fees', params })}
      />
      <RowLink icon="document-text-outline" title={tr('Results')} text={tr('Report cards for every term. Download as PDF.')} onPress={() => router.push({ pathname: '/parent/child/[id]/results', params })} />
      <RowLink icon="calendar-outline" title={tr('School calendar')} text={tr('Term dates, holidays and school events.')} onPress={() => router.push({ pathname: '/parent/child/[id]/calendar', params } as never)} />
      <RowLink icon="book-outline" title={tr('Subjects')} text={tr('Their subjects, teachers and department.')} onPress={() => router.push({ pathname: '/parent/child/[id]/subjects', params } as never)} />
      <RowLink icon="time-outline" title={tr('Exam timetable')} text={tr('When and where they sit each paper.')} onPress={() => router.push({ pathname: '/parent/child/[id]/exam-timetable', params } as never)} />
      {has('documents') && (
        <RowLink icon="card-outline" title={tr('ID card')} text={tr('Their school ID card, front and back.')} onPress={() => router.push({ pathname: '/parent/child/[id]/id-card', params })} />
      )}
    </Screen>
  )
}
