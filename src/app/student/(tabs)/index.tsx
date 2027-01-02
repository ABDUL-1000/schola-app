import { View } from 'react-native'
import { router } from 'expo-router'
import type { Href } from 'expo-router'
import { Ionicons } from '@expo/vector-icons'
import { Card, RowLink, Screen, Txt, useColors } from '@/core/ui'
import { useMyAttendance } from '@/features/school/api'
import { AttendanceWeeks } from '@/features/school/attendance-weeks'
import { radius, space } from '@/core/theme'
import { AccountBar } from '@/features/account-bar'
import { useHub } from '@/features/student/practice'
import { allows, useStudentModules } from '@/features/school/modules'
import { OfflineNotice } from '@/features/offline-ready-card'

import { tr } from '@/core/i18n'
/** Student dashboard (JSS–SS): AI tutor, CBT practice, results and ID card. */
export default function StudentHome() {
  const c = useColors()
  const hub = useHub()
  const stats = hub.data?.stats
  const unfinished = hub.data?.unfinished.length ?? 0
  // Things the school's plan leaves out are hidden.
  const has = allows(useStudentModules().data)
  const attendance = useMyAttendance()
  const att = attendance.data

  return (
    <Screen
      refreshing={hub.isRefetching}
      onRefresh={() => {
        void hub.refetch()
        void attendance.refetch()
      }}
    >
      <AccountBar subtitle={tr('Student')} />
      <OfflineNotice />
      <View style={{ backgroundColor: c.primary, borderRadius: radius.lg, padding: space(4), gap: space(2) }}>
        <Txt variant="subtitle" weight="semibold" style={{ color: c.white }}>
          {tr('Ready to learn?')}
        </Txt>
        <Txt style={{ color: c.white, opacity: 0.9 }}>{tr('Practise past questions, take your teachers\' quizzes, and ask the AI tutor when you\'re stuck.')}</Txt>
        {stats ? (
          <View style={{ flexDirection: 'row', gap: space(4), marginTop: space(1) }}>
            {[
              { k: 'XP', v: stats.xp },
              { k: 'Accuracy', v: `${stats.accuracy}%` },
              { k: 'Day streak', v: stats.streakDays },
            ].map((s) => (
              <View key={s.k}>
                <Txt variant="subtitle" weight="semibold" style={{ color: c.white }}>
                  {s.v}
                </Txt>
                <Txt variant="small" style={{ color: c.white, opacity: 0.85 }}>
                  {s.k}
                </Txt>
              </View>
            ))}
          </View>
        ) : null}
      </View>

      {att && att.timesMarked ? (
        <Card style={{ gap: space(2) }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: space(2) }}>
            <Ionicons name="calendar-outline" size={20} color={c.primary} />
            <Txt weight="semibold" style={{ flex: 1 }}>
              {tr('My attendance')}
            </Txt>
            <Txt variant="subtitle" weight="semibold" style={{ color: (att.percent ?? 0) >= 90 ? c.success : (att.percent ?? 0) >= 75 ? c.warning : c.danger }}>
              {att.percent ?? 0}%
            </Txt>
          </View>
          <AttendanceWeeks summary={att} max={3} />
        </Card>
      ) : null}

      {has('ai') && (
        <RowLink icon="sparkles-outline" title={tr('AI Tutor')} text={tr('Ask anything: step-by-step solutions, simple explanations, quick quizzes.')} onPress={() => router.push('/student/tutor')} />
      )}
      {has('practice') && (
        <RowLink
          icon="desktop-outline"
          title={tr('CBT practice')}
          text={unfinished ? tr('You have {{unfinished}} unfinished test{{value}}. Pick up where you stopped.', { unfinished: unfinished, value: unfinished === 1 ? '' : 's' }) : tr('Teacher quizzes, WAEC, NECO, BECE and JAMB past questions, and AI quizzes.')}
          tone={unfinished ? 'warning' : 'primary'}
          onPress={() => router.push('/student/practice' as Href)}
        />
      )}
      <RowLink icon="document-text-outline" title={tr('Results')} text={tr('Your report cards. Download as PDF.')} tone="success" onPress={() => router.push('/student/results')} />
      <RowLink icon="calendar-outline" title={tr('School calendar')} text={tr('Term dates, holidays and school events.')} onPress={() => router.push('/student/calendar' as Href)} />
      <RowLink icon="book-outline" title={tr('My subjects')} text={tr('Your subjects, teachers and department.')} onPress={() => router.push('/student/subjects' as Href)} />
      <RowLink icon="time-outline" title={tr('Exam timetable')} text={tr('When and where you sit each paper.')} onPress={() => router.push('/student/exam-timetable' as Href)} />
      <RowLink icon="calculator-outline" title={tr('Calculator')} text={tr('Scientific calculator. Works without internet.')} onPress={() => router.push('/student/calculator' as Href)} />
      {has('documents') && <RowLink icon="card-outline" title={tr('ID card')} text={tr('Your school ID card, front and back.')} onPress={() => router.push('/student/id-card')} />}
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: space(2), paddingHorizontal: space(1) }}>
        <Ionicons name="information-circle-outline" size={16} color={c.muted} />
        <Txt variant="small" tone="muted" style={{ flex: 1 }}>
          {tr('Assignments, timetable and more are on the student website.')}
        </Txt>
      </View>
    </Screen>
  )
}
