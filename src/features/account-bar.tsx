import { Alert, Pressable, View } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { useAuth } from '@/core/auth'
import { Txt, useColors } from '@/core/ui'
import { space } from '@/core/theme'
import { Avatar } from './avatar'

/** Top of each dashboard: greeting, photo and a sign-out button. */
export function AccountBar({ subtitle }: { subtitle: string }) {
  const { session, signOut } = useAuth()
  const c = useColors()
  const name = session?.user.name ?? ''
  const first = name.split(' ')[0] || 'there'
  const confirm = () =>
    Alert.alert('Sign out?', 'You can sign in again any time.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Sign out', style: 'destructive', onPress: () => void signOut() },
    ])
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: space(3), marginBottom: space(1) }}>
      <Avatar name={name} uri={session?.user.photo} />
      <View style={{ flex: 1 }}>
        <Txt variant="title">Hi, {first}</Txt>
        <Txt tone="muted">{subtitle}</Txt>
      </View>
      <Pressable onPress={confirm} accessibilityRole="button" accessibilityLabel="Sign out" hitSlop={10}>
        <Ionicons name="log-out-outline" size={24} color={c.muted} />
      </Pressable>
    </View>
  )
}
