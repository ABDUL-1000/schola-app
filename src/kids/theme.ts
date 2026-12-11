import { Platform } from 'react-native'

/**
 * Kids mode look: bright, warm and chunky, with a "3D" feel that stays light on cheap tablets.
 *  - Every colour has a darker "depth" partner. Buttons and tiles sit on a slab of it, so
 *    they look raised, and they press down into it when tapped.
 *  - Fredoka: a round, friendly font that young readers find easy.
 *  - Big touch targets (64+), big radii, no thin lines.
 * The parent and student screens keep the normal Schola theme (src/core/theme.ts).
 */

export const kidColors = {
  sky: '#7FD4FF',
  skyDeep: '#3BA9E8',
  cloud: '#FFFFFF',
  ink: '#2B2350', // text: deep purple reads softer than black
  inkSoft: '#6E6890',
  paper: '#FFF9EC', // warm cream background

  sun: '#FFC93C',
  sunDepth: '#E0A100',
  leaf: '#58CC02',
  leafDepth: '#3F9A00',
  coral: '#FF6B6B',
  coralDepth: '#D94848',
  grape: '#9B6BFF',
  grapeDepth: '#7444E0',
  ocean: '#1CB0F6',
  oceanDepth: '#0A8BC9',
  berry: '#FF4FA3',
  berryDepth: '#D62F82',

  locked: '#D9D5E8',
  lockedDepth: '#B4AECB',
  star: '#FFD23F',
  white: '#FFFFFF',
}

/** A colour and its darker slab, for raised tiles and buttons. */
export type Tone = 'sun' | 'leaf' | 'coral' | 'grape' | 'ocean' | 'berry' | 'locked'
export const tone = (t: Tone) => ({ face: kidColors[t], depth: kidColors[`${t}Depth` as const] })

/** Fredoka, loaded in the root layout. */
export const kidFonts = {
  regular: 'Fredoka_400Regular',
  medium: 'Fredoka_500Medium',
  semibold: 'Fredoka_600SemiBold',
  bold: 'Fredoka_700Bold',
}

/** Bigger than the grown-up app: words a 4-year-old can see from arm's length. */
export const kidSize = { hero: 40, title: 28, subtitle: 22, body: 18, small: 15 }

export const kidRadius = { md: 20, lg: 28, xl: 36, pill: 999 }

/** How far raised things stand up from their slab. */
export const DEPTH = 6

export const kidShadow = Platform.select({
  ios: { shadowColor: '#2B2350', shadowOpacity: 0.18, shadowRadius: 10, shadowOffset: { width: 0, height: 6 } },
  default: { elevation: 4 },
})
