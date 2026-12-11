import { View } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { Badge, Card, Screen, Txt, useColors } from '@/core/ui'
import { radius, space } from '@/core/theme'
import { AccountBar } from '@/features/account-bar'

/** Student dashboard (JSS–SS). Lessons, games and exam prep arrive in later phases. */
export default function StudentHome() {
  const c = useColors()
  const soon: { icon: keyof typeof Ionicons.glyphMap; title: string; text: string }[] = [
    { icon: 'book-outline', title: 'Lessons', text: 'Short, game-style lessons for every subject.' },
    { icon: 'trophy-outline', title: 'Quiz battles', text: 'Levels, XP, streaks and class leaderboards.' },
    { icon: 'library-outline', title: 'Storybooks', text: 'Stories and novels with chapter quizzes.' },
    { icon: 'school-outline', title: 'Exam prep', text: 'BECE, WAEC, NECO, JAMB and Post-UTME practice.' },
  ]
  return (
    <Screen>
      <AccountBar subtitle="Student" />
      <View style={{ backgroundColor: c.primary, borderRadius: radius.lg, padding: space(4), gap: space(1.5) }}>
        <Txt variant="subtitle" weight="semibold" style={{ color: c.white }}>
          Your learning space
        </Txt>
        <Txt style={{ color: c.white, opacity: 0.9 }}>Everything below is on its way. Keep using the student website for quizzes and past questions for now.</Txt>
      </View>
      {soon.map((s) => (
        <Card key={s.title} style={{ flexDirection: 'row', alignItems: 'center', gap: space(3) }}>
          <Ionicons name={s.icon} size={24} color={c.primary} />
          <View style={{ flex: 1, gap: 2 }}>
            <Txt weight="semibold">{s.title}</Txt>
            <Txt variant="small" tone="muted">
              {s.text}
            </Txt>
          </View>
          <Badge label="Soon" tone="muted" />
        </Card>
      ))}
    </Screen>
  )
}
