import { Stack } from 'expo-router'
import { useColors } from '@/core/ui'

/** The student area's screens (swipe back on iOS, Android back button). */
export default function StudentLayout() {
  const c = useColors()
  return <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: c.appBg } }} />
}
