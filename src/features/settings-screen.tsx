import { useState } from 'react'
import { Alert, View } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { api, errorText } from '@/core/api'
import { useAuth } from '@/core/auth'
import { Button, Card, Notice, PageHeader, PasswordField, Screen, Txt, useColors } from '@/core/ui'
import { space } from '@/core/theme'
import { Avatar } from './avatar'
import { LanguageCard } from './language-card'
import { OfflineReadyCard } from './offline-ready-card'

import { tr } from '@/core/i18n'
/** Account settings for parents and students: who's signed in, change password, sign out. */
export function SettingsScreen() {
  const c = useColors()
  const { session, signOut } = useAuth()
  const [oldPassword, setOld] = useState('')
  const [newPassword, setNew] = useState('')
  const [again, setAgain] = useState('')
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState<{ tone: 'success' | 'danger'; text: string } | null>(null)
  const student = session?.role === 'STUDENT'

  const change = async () => {
    setMsg(null)
    if (newPassword.length < 8) return setMsg({ tone: 'danger', text: 'Use at least 8 characters for the new password.' })
    if (newPassword !== again) return setMsg({ tone: 'danger', text: "The new passwords don't match." })
    setBusy(true)
    try {
      await api.patch(student ? '/student/auth/password/change' : '/guardian/auth/password/change', { oldPassword, newPassword })
      setOld('')
      setNew('')
      setAgain('')
      setMsg({ tone: 'success', text: 'Password changed.' })
    } catch (e) {
      setMsg({ tone: 'danger', text: errorText(e, "Couldn't change the password") })
    }
    setBusy(false)
  }

  const confirmSignOut = () =>
    Alert.alert(tr('Sign out?'), tr('You can sign in again any time.'), [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Sign out', style: 'destructive', onPress: () => void signOut() },
    ])

  return (
    <Screen>
      <PageHeader title={tr('Settings')} />
      <Card style={{ flexDirection: 'row', alignItems: 'center', gap: space(3) }}>
        <Avatar name={session?.user.name ?? ''} uri={session?.user.photo} size={52} />
        <View style={{ flex: 1 }}>
          <Txt variant="title">{session?.user.name}</Txt>
          <Txt tone="muted">{session?.user.email ?? (student ? 'Student' : 'Parent')}</Txt>
        </View>
      </Card>

      <LanguageCard />
      <OfflineReadyCard />

      <Card>
        <Txt variant="title">{tr('Change password')}</Txt>
        <PasswordField label={tr('Current password')} value={oldPassword} onChangeText={setOld} textContentType="password" />
        <PasswordField label={tr('New password')} value={newPassword} onChangeText={setNew} textContentType="newPassword" />
        <PasswordField label={tr('New password again')} value={again} onChangeText={setAgain} textContentType="newPassword" />
        {msg ? <Notice tone={msg.tone} text={msg.text} /> : null}
        <Button title={tr('Change password')} loading={busy} disabled={!oldPassword || !newPassword || !again} onPress={() => void change()} />
      </Card>

      <Button title={tr('Sign out')} variant="danger" icon={<Ionicons name="log-out-outline" size={18} color={c.white} />} onPress={confirmSignOut} />
    </Screen>
  )
}
