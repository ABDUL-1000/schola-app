import { Tabs } from 'expo-router'
import { tabIcon, useTabOptions } from '@/features/tab-bar'
import { allows, useStudentModules } from '@/features/school/modules'

/** Student bottom tabs. Tests, the ID card and other inner pages open over them. */
export default function StudentTabs() {
  // Tabs the school's plan leaves out are hidden (href: null).
  const has = allows(useStudentModules().data)
  return (
    <Tabs screenOptions={useTabOptions()}>
      <Tabs.Screen name="index" options={{ title: 'Home', tabBarIcon: tabIcon('home-outline') }} />
      <Tabs.Screen name="practice" options={{ title: 'Practice', tabBarIcon: tabIcon('desktop-outline'), ...(has('practice') ? {} : { href: null }) }} />
      <Tabs.Screen name="tutor" options={{ title: 'AI Tutor', tabBarIcon: tabIcon('sparkles-outline'), ...(has('ai') ? {} : { href: null }) }} />
      <Tabs.Screen name="results" options={{ title: 'Results', tabBarIcon: tabIcon('document-text-outline') }} />
      <Tabs.Screen name="settings" options={{ title: 'Settings', tabBarIcon: tabIcon('settings-outline') }} />
    </Tabs>
  )
}
