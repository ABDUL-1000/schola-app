import { useEffect } from 'react'
import { Stack } from 'expo-router'
import { sendAttempts, useRefreshLearn } from '@/kids/api'
import { flushQueue, syncWhenOnline } from '@/kids/offline'
import { releaseVoice } from '@/kids/voice'
import { kidColors } from '@/kids/theme'

/**
 * Kids mode. No swipe-back (little fingers swipe by accident): leaving goes through the
 * grown-up check. Results finished offline upload as soon as the internet is back.
 */
export default function KidsLayout() {
  const refresh = useRefreshLearn()
  useEffect(() => {
    void flushQueue(sendAttempts).then((n) => {
      if (n > 0) void refresh()
    })
    const stop = syncWhenOnline(sendAttempts, () => void refresh())
    return () => {
      stop()
      releaseVoice()
    }
  }, [refresh])

  return <Stack screenOptions={{ headerShown: false, gestureEnabled: false, contentStyle: { backgroundColor: kidColors.paper }, animation: 'fade' }} />
}
