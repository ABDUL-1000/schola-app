import { Appearance } from 'react-native'
import AsyncStorage from '@react-native-async-storage/async-storage'

/** Light, dark, or follow the phone. Kept on this phone. */
export type ThemeChoice = 'light' | 'dark' | 'system'

const KEY = 'schola.theme'

function apply(choice: ThemeChoice) {
  Appearance.setColorScheme(choice === 'system' ? 'unspecified' : choice)
}

/** Apply the saved choice (called once when the app starts). */
export async function loadTheme(): Promise<ThemeChoice> {
  const v = (await AsyncStorage.getItem(KEY).catch(() => null)) as ThemeChoice | null
  const choice: ThemeChoice = v === 'light' || v === 'dark' ? v : 'system'
  apply(choice)
  return choice
}

export async function saveTheme(choice: ThemeChoice) {
  apply(choice)
  await AsyncStorage.setItem(KEY, choice).catch(() => undefined)
}
