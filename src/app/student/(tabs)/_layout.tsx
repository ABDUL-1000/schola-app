import { Tabs } from 'expo-router'
import { tabIcon, useTabOptions } from '@/features/tab-bar'

/** Student bottom tabs. Tests, the ID card and other inner pages open over them. */
export default function StudentTabs() {
  return (
    <Tabs screenOptions={useTabOptions()}>
      <Tabs.Screen name="index" options={{ title: 'Home', tabBarIcon: tabIcon('home-outline') }} />
      <Tabs.Screen name="practice" options={{ title: 'Practice', tabBarIcon: tabIcon('desktop-outline') }} />
      <Tabs.Screen name="tutor" options={{ title: 'AI Tutor', tabBarIcon: tabIcon('sparkles-outline') }} />
      <Tabs.Screen name="results" options={{ title: 'Results', tabBarIcon: tabIcon('document-text-outline') }} />
      <Tabs.Screen name="settings" options={{ title: 'Settings', tabBarIcon: tabIcon('settings-outline') }} />
    </Tabs>
  )
}
