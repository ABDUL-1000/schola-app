import { Pressable, View } from 'react-native'
import { router } from 'expo-router'
import { Ionicons } from '@expo/vector-icons'
import { errorText } from '@/core/api'
import { Badge, Card, Empty, Loading, Notice, Screen, Txt, useColors } from '@/core/ui'
import { radius, space } from '@/core/theme'
import { AccountBar } from '@/features/account-bar'
import { Avatar } from '@/features/avatar'
import { childName, useChildren } from '@/features/parent/children'

/** Parent dashboard: linked children, and the entry to Kids mode (Phase 2). */
export default function ParentHome() {
  const c = useColors()
  const children = useChildren()

  return (
    <Screen refreshing={children.isRefetching} onRefresh={() => void children.refetch()}>
      <AccountBar subtitle="Parent" />

      {/* Kids learning: opens the Kids mode preview until the lessons are built. */}
      <Pressable
        accessibilityRole="button"
        onPress={() => router.push('/kids')}
        style={({ pressed }) => ({ backgroundColor: c.primary, borderRadius: radius.lg, padding: space(4), gap: space(1.5), opacity: pressed ? 0.9 : 1 })}
      >
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: space(2) }}>
          <Ionicons name="sparkles" size={20} color={c.white} />
          <Txt variant="subtitle" weight="semibold" style={{ color: c.white }}>
            Learn &amp; play
          </Txt>
          <Badge label="Preview" tone="warning" />
        </View>
        <Txt style={{ color: c.white, opacity: 0.9 }}>Fun lessons for your little ones: letter sounds, reading, numbers and stories, right here on this tablet.</Txt>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: space(1) }}>
          <Txt weight="semibold" style={{ color: c.white }}>
            Take a look
          </Txt>
          <Ionicons name="arrow-forward" size={16} color={c.white} />
        </View>
      </Pressable>

      <Txt variant="subtitle" weight="semibold" style={{ marginTop: space(2) }}>
        My children
      </Txt>
      {children.isLoading ? (
        <Loading />
      ) : children.error ? (
        <Notice tone="danger" text={errorText(children.error, 'Could not load your children')} />
      ) : !children.data?.length ? (
        <Empty icon={<Ionicons name="people-outline" size={36} color={c.muted} />} title="No children linked yet" text="When your child's school adds you as a parent, they'll appear here." />
      ) : (
        children.data.map((child) => (
          <Card key={child.id} style={{ flexDirection: 'row', alignItems: 'center', gap: space(3) }}>
            <Avatar name={childName(child)} uri={child.profileImage} size={48} />
            <View style={{ flex: 1, gap: 2 }}>
              <Txt weight="semibold" numberOfLines={1}>
                {childName(child)}
              </Txt>
              <Txt variant="small" tone="muted" numberOfLines={1}>
                {[child.placement, child.school?.schoolName].filter(Boolean).join(' · ') || 'Schola learner'}
              </Txt>
            </View>
          </Card>
        ))
      )}
    </Screen>
  )
}
