import { View } from 'react-native'
import { useAuth } from '@/core/auth'
import { Txt } from '@/core/ui'
import { space } from '@/core/theme'
import { Avatar } from './avatar'

import { tr } from '@/core/i18n'
/** Top of each dashboard: greeting and photo (settings and sign out are in the Settings tab). */
export function AccountBar({ subtitle }: { subtitle: string }) {
  const { session } = useAuth()
  const name = session?.user.name ?? ''
  const first = name.split(' ')[0] || 'there'
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: space(3), marginBottom: space(1) }}>
      <Avatar name={name} uri={session?.user.photo} />
      <View style={{ flex: 1 }}>
        <Txt variant="title">{tr('Hi, {{first}}', { first: first })}</Txt>
        <Txt tone="muted">{subtitle}</Txt>
      </View>
    </View>
  )
}
