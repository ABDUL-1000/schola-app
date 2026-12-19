import { View } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { useNetInfo } from '@react-native-community/netinfo'
import { useAuth } from '@/core/auth'
import { Button, Card, Notice, Txt, useColors } from '@/core/ui'
import { space } from '@/core/theme'
import { tr } from '@/core/i18n'
import { downloadForOffline, useOfflineReady } from './offline-download'

const when = (at: number) => new Date(at).toLocaleString([], { weekday: 'short', hour: '2-digit', minute: '2-digit' })

/** Settings: what's saved for use without internet, and a button to update it now. */
export function OfflineReadyCard() {
  const c = useColors()
  const { role } = useAuth()
  const net = useNetInfo()
  const { ready, running } = useOfflineReady()
  const offline = net.isConnected === false
  const parent = role === 'GUARDIAN'

  const line = running
    ? tr('Saving results, report cards and more on this phone…')
    : ready
      ? parent
        ? tr('Saved {{at}} · {{people}} children · {{reportCards}} report cards · fees, attendance and ID cards', { at: when(ready.at), people: ready.people, reportCards: ready.reportCards })
        : tr('Saved {{at}} · {{reportCards}} report cards · results and ID card', { at: when(ready.at), reportCards: ready.reportCards })
      : offline
        ? tr('Nothing saved yet. Connect to the internet once to save it on this phone.')
        : tr('Not saved yet.')

  return (
    <Card>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: space(2) }}>
        <Ionicons name={ready && !running ? 'cloud-done-outline' : 'cloud-download-outline'} size={20} color={ready ? c.success : c.muted} />
        <Txt variant="subtitle" weight="semibold" style={{ flex: 1 }}>
          {tr('Ready for offline')}
        </Txt>
      </View>
      <Txt tone="muted">{line}</Txt>
      {ready && ready.failed > 0 && !running ? <Txt tone="muted">{tr('{{failed}} could not be saved. They will be tried again when you are online.', { failed: ready.failed })}</Txt> : null}
      {!offline && role ? <Button title={tr('Update now')} variant="outline" loading={running} onPress={() => void downloadForOffline(role)} /> : null}
    </Card>
  )
}

/** Home: a line saying the app is showing what was saved, when there's no internet. */
export function OfflineNotice() {
  const net = useNetInfo()
  const { ready } = useOfflineReady()
  if (net.isConnected !== false) return null
  return <Notice tone="primary" text={ready ? tr("You're offline. Showing what was saved {{at}}.", { at: when(ready.at) }) : tr("You're offline. Connect once to save your school information on this phone.")} />
}
