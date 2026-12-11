import { Image, View } from 'react-native'
import { Txt, useColors } from '@/core/ui'

/** A round photo, or the person's initials when there is none. */
export function Avatar({ name, uri, size = 44 }: { name: string; uri?: string | null; size?: number }) {
  const c = useColors()
  const initials = name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join('')
  return uri ? (
    <Image source={{ uri }} style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: c.border }} accessibilityLabel={name} />
  ) : (
    <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: c.primarySoft, alignItems: 'center', justifyContent: 'center' }}>
      <Txt weight="semibold" tone="primary" style={{ fontSize: size * 0.36 }}>
        {initials || '?'}
      </Txt>
    </View>
  )
}
