import { Pressable, View } from 'react-native'
import { router } from 'expo-router'
import type { Href } from 'expo-router'
import { Ionicons } from '@expo/vector-icons'
import { errorText } from '@/core/api'
import { Badge, Button, Card, Empty, Loading, Notice, Screen, Txt, naira, useColors } from '@/core/ui'
import { radius, space } from '@/core/theme'
import { AccountBar } from '@/features/account-bar'
import { Avatar } from '@/features/avatar'
import { childName, useChildren } from '@/features/parent/children'
import { flipX } from '@/core/rtl'
import { OfflineNotice } from '@/features/offline-ready-card'

import { tr } from '@/core/i18n'
/** Parent dashboard: linked children (tap for attendance, results, fees, ID card), and Kids mode. */
export default function ParentHome() {
  const c = useColors()
  const children = useChildren()

  return (
    <Screen refreshing={children.isRefetching} onRefresh={() => void children.refetch()}>
      <AccountBar subtitle={tr('Parent')} />
      <OfflineNotice />

      {/* Kids mode: the child picker, then the worlds. */}
      <Pressable
        accessibilityRole="button"
        onPress={() => router.push('/kids')}
        style={({ pressed }) => ({ backgroundColor: c.primary, borderRadius: radius.lg, padding: space(4), gap: space(1.5), opacity: pressed ? 0.9 : 1 })}
      >
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: space(2) }}>
          <Ionicons name="sparkles" size={20} color={c.white} />
          <Txt variant="subtitle" weight="semibold" style={{ color: c.white }}>
            {tr('Learn & play')}
          </Txt>
        </View>
        <Txt style={{ color: c.white, opacity: 0.9 }}>{tr('Fun lessons for your little ones: letter sounds, reading, numbers and stories, right here on this tablet.')}</Txt>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: space(1) }}>
          <Txt weight="semibold" style={{ color: c.white }}>
            {tr('Start learning')}
          </Txt>
          <Ionicons name="arrow-forward" size={16} color={c.white} style={flipX} />
        </View>
      </Pressable>

      {/* Grown-up side of Learn: progress reports and plans. */}
      <Card onPress={() => router.push('/parent/learning')} style={{ flexDirection: 'row', alignItems: 'center', gap: space(3) }}>
        <Ionicons name="school-outline" size={26} color={c.primary} />
        <View style={{ flex: 1, gap: 2 }}>
          <Txt weight="semibold">{tr('Learning progress & plans')}</Txt>
          <Txt variant="small" tone="muted">
            {tr('See how each child is doing, and open every lesson with a plan.')}
          </Txt>
        </View>
        <Ionicons name="chevron-forward" size={18} color={c.muted} style={flipX} />
      </Card>

      <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: space(2) }}>
        <Txt variant="subtitle" weight="semibold" style={{ flex: 1 }}>
          {tr('My children')}
        </Txt>
        <Button title={tr('Link a child')} variant="ghost" icon={<Ionicons name="add" size={18} color={c.primary} />} onPress={() => router.push('/parent/link')} />
      </View>
      {children.isLoading ? (
        <Loading />
      ) : children.error ? (
        <Notice tone="danger" text={errorText(children.error, 'Could not load your children')} />
      ) : !children.data?.length ? (
        <Empty icon={<Ionicons name="people-outline" size={36} color={c.muted} />} title={tr('No children linked yet')} text={tr('Ask the school for your child\'s link code, then tap Link a child.')} />
      ) : (
        children.data.map((child) => (
          <Card key={child.id} onPress={() => router.push(`/parent/child/${child.id}?name=${encodeURIComponent(childName(child))}` as Href)} style={{ flexDirection: 'row', alignItems: 'center', gap: space(3) }}>
            <Avatar name={childName(child)} uri={child.profileImage} size={48} />
            <View style={{ flex: 1, gap: 2 }}>
              <Txt weight="semibold" numberOfLines={1}>
                {childName(child)}
              </Txt>
              <Txt variant="small" tone="muted" numberOfLines={1}>
                {[child.placement, child.school?.schoolName].filter(Boolean).join(' · ') || 'Schola learner'}
              </Txt>
              {child.feesOwed ? <Badge label={tr('{{value}} fees owed', { value: naira(child.feesOwed) })} tone="warning" /> : null}
            </View>
            <Ionicons name="chevron-forward" size={18} color={c.muted} style={flipX} />
          </Card>
        ))
      )}
    </Screen>
  )
}
