import { useEffect, useRef, useState } from 'react'
import { AppState, Linking, Platform, Pressable, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { useQuery } from '@tanstack/react-query'
import { Ionicons } from '@expo/vector-icons'
import * as Updates from 'expo-updates'
import * as Application from 'expo-application'
import { get } from './api'
import { Button, Txt, useColors } from './ui'
import { radius, space } from './theme'
import { Logo } from '@/features/logo'

import { tr } from '@/core/i18n'
/**
 * Keeping the app up to date.
 *
 * 1. Over-the-air updates (EAS Update): new app code is downloaded in the
 *    background when the app opens or comes back to the front. When it's ready,
 *    a small bar offers "Restart"; otherwise it's used next time the app starts.
 * 2. Minimum version: the server says the lowest version still allowed
 *    (FAMILY_APP_MIN_VERSION). Older installs see a full-screen "Please update".
 */

const CHECK_EVERY_MS = 30 * 60_000

/** Look for new app code now and then (not in development builds). */
function useBackgroundUpdates() {
  const last = useRef(0)
  useEffect(() => {
    if (__DEV__ || !Updates.isEnabled) return
    const check = async () => {
      if (Date.now() - last.current < CHECK_EVERY_MS) return
      last.current = Date.now()
      try {
        const r = await Updates.checkForUpdateAsync()
        if (r.isAvailable) await Updates.fetchUpdateAsync()
      } catch {
        // Offline or the update server is busy: try again later.
      }
    }
    void check()
    const sub = AppState.addEventListener('change', (s) => s === 'active' && void check())
    return () => sub.remove()
  }, [])
}

/** "1.10.0" > "1.9.3" */
export function compareVersions(a: string, b: string) {
  const pa = a.split('.').map((n) => parseInt(n, 10) || 0)
  const pb = b.split('.').map((n) => parseInt(n, 10) || 0)
  for (let i = 0; i < Math.max(pa.length, pb.length); i++) {
    const d = (pa[i] ?? 0) - (pb[i] ?? 0)
    if (d) return d > 0 ? 1 : -1
  }
  return 0
}

interface VersionInfo {
  minVersion: string
  latestVersion: string | null
  androidUrl: string | null
  iosUrl: string | null
}

/** Whether this install is too old (or just behind), from the server. */
function useVersionGate() {
  const q = useQuery({
    queryKey: ['app-version'],
    queryFn: () => get<VersionInfo>('/public/app-version/family'),
    staleTime: CHECK_EVERY_MS,
    refetchInterval: CHECK_EVERY_MS,
    retry: 0,
  })
  const mine = Application.nativeApplicationVersion
  const info = q.data
  if (!info || !mine) return { required: false, behind: false, url: null, mine }
  return {
    required: compareVersions(mine, info.minVersion) < 0,
    behind: !!info.latestVersion && compareVersions(mine, info.latestVersion) < 0,
    url: Platform.OS === 'ios' ? info.iosUrl : info.androidUrl,
    mine,
  }
}

/** Put once near the top of the app. Shows the update bar, or blocks a too-old app. */
export function AppUpdates() {
  useBackgroundUpdates()
  const { isUpdatePending } = Updates.useUpdates()
  const gate = useVersionGate()
  const [dismissed, setDismissed] = useState(false)

  if (gate.required) return <UpdateRequired url={gate.url} version={gate.mine} />
  if (isUpdatePending && !dismissed) return <UpdateReadyBar onLater={() => setDismissed(true)} />
  return null
}

function UpdateReadyBar({ onLater }: { onLater: () => void }) {
  const c = useColors()
  const insets = useSafeAreaInsets()
  return (
    <View
      style={{
        position: 'absolute',
        left: space(3),
        right: space(3),
        bottom: insets.bottom + 72,
        flexDirection: 'row',
        alignItems: 'center',
        gap: space(2),
        padding: space(3),
        borderRadius: radius.lg,
        backgroundColor: c.card,
        borderWidth: 1,
        borderColor: c.border,
        shadowColor: '#000',
        shadowOpacity: 0.15,
        shadowRadius: 12,
        shadowOffset: { width: 0, height: 4 },
        elevation: 6,
      }}
    >
      <Ionicons name="sparkles-outline" size={20} color={c.primary} />
      <Txt weight="medium" style={{ flex: 1 }}>
        {tr('A new version is ready')}
      </Txt>
      <Pressable onPress={onLater} hitSlop={8} accessibilityRole="button">
        <Txt tone="muted">{tr('Later')}</Txt>
      </Pressable>
      <Pressable onPress={() => void Updates.reloadAsync()} hitSlop={8} accessibilityRole="button">
        <Txt weight="semibold" style={{ color: c.primary }}>
          {tr('Restart')}
        </Txt>
      </Pressable>
    </View>
  )
}

function UpdateRequired({ url, version }: { url: string | null; version: string | null }) {
  const c = useColors()
  return (
    <View
      style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: c.appBg, alignItems: 'center', justifyContent: 'center', padding: space(6), gap: space(4) }}
    >
      <Logo height={40} />
      <Ionicons name="cloud-download-outline" size={48} color={c.primary} />
      <Txt variant="title" style={{ textAlign: 'center' }}>
        {tr('Please update Schola')}
      </Txt>
      <Txt tone="muted" style={{ textAlign: 'center' }}>
        {tr('This version{{value}} is no longer supported. Update to keep following school work and learning.', { value: version ? ` (${version})` : '' })}
      </Txt>
      {url ? <Button title={Platform.OS === 'ios' ? tr('Open the App Store') : tr('Update now')} onPress={() => void Linking.openURL(url)} /> : null}
    </View>
  )
}
