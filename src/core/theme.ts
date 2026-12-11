import { Platform } from 'react-native'

/**
 * Schola's look on mobile. Same palette as the web portals: grey app background
 * (#EBEBEB) with white cards, Schola blue as the one accent colour.
 * Shared by the staff, student and parent apps.
 */
export const colors = {
  appBg: '#EBEBEB',
  card: '#FFFFFF',
  text: '#1D1D1F',
  muted: '#6B7280',
  border: '#E2E2E5',
  primary: '#0B5CAB',
  primarySoft: '#E7F0FA',
  success: '#0F8A4F',
  successSoft: '#E3F5EC',
  warning: '#B45309',
  warningSoft: '#FDF1DC',
  danger: '#C62828',
  dangerSoft: '#FDE8E8',
  white: '#FFFFFF',
}

export const darkColors: typeof colors = {
  appBg: '#111214',
  card: '#1C1D21',
  text: '#F2F2F3',
  muted: '#9CA0A8',
  border: '#2C2E33',
  primary: '#4A9BE8',
  primarySoft: '#1B2A3A',
  success: '#3FBF7F',
  successSoft: '#163024',
  warning: '#E0A04A',
  warningSoft: '#33281A',
  danger: '#F06A6A',
  dangerSoft: '#3A1E1E',
  white: '#FFFFFF',
}

/** Poppins, loaded in the root layout. */
export const fonts = {
  regular: 'Poppins_400Regular',
  medium: 'Poppins_500Medium',
  semibold: 'Poppins_600SemiBold',
  bold: 'Poppins_700Bold',
}

/** Text sizes: titles 16, subtitles 14, body 13, small 11 (phone sizes, like the web). */
export const size = { display: 24, title: 16, subtitle: 14, body: 13, small: 11 }

export const radius = { sm: 8, md: 12, lg: 16, pill: 999 }
export const space = (n: number) => n * 4

export const shadow = Platform.select({
  ios: { shadowColor: '#000', shadowOpacity: 0.06, shadowRadius: 8, shadowOffset: { width: 0, height: 2 } },
  default: { elevation: 1 },
})
