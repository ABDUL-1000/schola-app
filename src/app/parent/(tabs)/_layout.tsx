import { router, Tabs } from 'expo-router'
import { tabIcon, useTabOptions } from '@/features/tab-bar'

/** Parent bottom tabs. "Kids" opens Kids mode full screen; a child's pages open over the tabs. */
export default function ParentTabs() {
  return (
    <Tabs screenOptions={useTabOptions()}>
      <Tabs.Screen name="index" options={{ title: 'Home', tabBarIcon: tabIcon('home-outline') }} />
      <Tabs.Screen
        name="kids"
        options={{ title: 'Kids', tabBarIcon: tabIcon('happy-outline') }}
        listeners={{
          tabPress: (e) => {
            e.preventDefault()
            router.push('/kids')
          },
        }}
      />
      <Tabs.Screen name="learning" options={{ title: 'Learning', tabBarIcon: tabIcon('school-outline') }} />
      <Tabs.Screen name="settings" options={{ title: 'Settings', tabBarIcon: tabIcon('settings-outline') }} />
    </Tabs>
  )
}
