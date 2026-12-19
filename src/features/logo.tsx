import { Image, useColorScheme } from 'react-native'
import { BRAND } from '@/core/brand'

import { tr } from '@/core/i18n'
/** The Schola wordmark, navy on light screens and white on dark ones. */
export function Logo({ height = 26 }: { height?: number }) {
  const dark = useColorScheme() === 'dark'
  return <Image source={dark ? BRAND.wordmarkOnDark : BRAND.wordmark} style={{ height, width: height * BRAND.ratio.wordmark }} resizeMode="contain" accessibilityLabel={tr('Schola')} />
}
