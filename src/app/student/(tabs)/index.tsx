import { View } from 'react-native'
import { router } from 'expo-router'
import type { Href } from 'expo-router'
import { Ionicons } from '@expo/vector-icons'
import { RowLink, Screen, Txt, useColors } from '@/core/ui'
import { radius, space } from '@/core/theme'
import { AccountBar } from '@/features/account-bar'
import { useHub } from '@/features/student/practice'
import { allows, useStudentModules } from '@/features/school/modules'

/** Student dashboard (JSS–SS): AI tutor, CBT practice, results and ID card. */
export default function StudentHome() {
  const c = useColors()
  const hub = useHub()
  const stats = hub.data?.stats
  const unfinished = hub.data?.unfinished.length ?? 0
  // Things the school's plan leaves out are hidden.
  const has = allows(useStudentModules().data)

  return (
    <Screen refreshing={hub.isRefetching} onRefresh={() => void hub.refetch()}>
      <AccountBar subtitle="Student" />
      <View style={{ backgroundColor: c.primary, borderRadius: radius.lg, padding: space(4), gap: space(2) }}>
        <Txt variant="subtitle" weight="semibold" style={{ color: c.white }}>
          Ready to learn?
        </Txt>
        <Txt style={{ color: c.white, opacity: 0.9 }}>Practise past questions, take your teachers&apos; quizzes, and ask the AI tutor when you&apos;re stuck.</Txt>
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

      {has('ai') && (
        <RowLink icon="sparkles-outline" title="AI Tutor" text="Ask anything: step-by-step solutions, simple explanations, quick quizzes." onPress={() => router.push('/student/tutor')} />
      )}
      {has('practice') && (
        <RowLink
          icon="desktop-outline"
          title="CBT practice"
          text={unfinished ? `You have ${unfinished} unfinished test${unfinished === 1 ? '' : 's'}. Pick up where you stopped.` : 'Teacher quizzes, WAEC, NECO, BECE and JAMB past questions, and AI quizzes.'}
          tone={unfinished ? 'warning' : 'primary'}
          onPress={() => router.push('/student/practice' as Href)}
        />
      )}
      <RowLink icon="document-text-outline" title="Results" text="Your report cards. Download as PDF." tone="success" onPress={() => router.push('/student/results')} />
      {has('documents') && <RowLink icon="card-outline" title="ID card" text="Your school ID card, front and back." onPress={() => router.push('/student/id-card')} />}
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: space(2), paddingHorizontal: space(1) }}>
        <Ionicons name="information-circle-outline" size={16} color={c.muted} />
        <Txt variant="small" tone="muted" style={{ flex: 1 }}>
          Assignments, timetable and more are on the student website.
        </Txt>
      </View>
    </Screen>
  )
}
