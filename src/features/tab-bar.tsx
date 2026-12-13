import type { ComponentProps } from 'react'
import type { ColorValue } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { useColors } from '@/core/ui'
import { fonts } from '@/core/theme'

/** Shared look for the parent and student bottom tabs. */
export function useTabOptions() {
  const c = useColors()
  return {
    headerShown: false,
    tabBarActiveTintColor: c.primary,
    tabBarInactiveTintColor: c.muted,
    tabBarStyle: { backgroundColor: c.card, borderTopColor: c.border },
    tabBarLabelStyle: { fontFamily: fonts.medium, fontSize: 11 },
    sceneStyle: { backgroundColor: c.appBg },
  }
}

/** A tab icon: outline when idle, filled when selected. */
export function tabIcon(name: ComponentProps<typeof Ionicons>['name']) {
  const filled = String(name).replace(/-outline$/, '') as ComponentProps<typeof Ionicons>['name']
  function TabIcon({ color, size, focused }: { color: ColorValue; size: number; focused: boolean }) {
    return <Ionicons name={focused ? filled : name} size={size} color={color as string} />
  }
  return TabIcon
}
