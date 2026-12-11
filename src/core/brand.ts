import type { ImageSourcePropType } from 'react-native'
import config from '../../brand.config'

/**
 * Logos used inside the app. To switch one, point it at another file in assets/brand/
 * (or assets/app-icons/). The phone icon and splash are set in brand.config.js.
 */
export const BRAND = {
  name: 'Schola',
  colors: config.colors,
  /** Book mark on its own (no text). */
  mark: require('../../assets/brand/mark.png') as ImageSourcePropType,
  /** The two halves of the mark, used by the animated splash. Same size as `mark` so they line up. */
  markCover: require('../../assets/brand/mark-cover.png') as ImageSourcePropType,
  markPages: require('../../assets/brand/mark-pages.png') as ImageSourcePropType,
  /** Mark + "schola": navy text for light backgrounds, white text for dark ones. */
  wordmark: require('../../assets/brand/wordmark.png') as ImageSourcePropType,
  wordmarkOnDark: require('../../assets/brand/wordmark-white.png') as ImageSourcePropType,
  /** Width ÷ height of the artwork above, so it can be sized without stretching. */
  ratio: { mark: 774 / 1024, wordmark: 1600 / 480 },
  /** Background behind the animated splash; matches brand.config.js so the hand-off is seamless. */
  splashBackground: config.splash.backgroundColor,
  splashImageWidth: config.splash.imageWidth,
} as const
