import i18n from 'i18next'
import { initReactI18next } from 'react-i18next'
import { Alert, DevSettings, I18nManager } from 'react-native'
import AsyncStorage from '@react-native-async-storage/async-storage'
import * as Updates from 'expo-updates'
import { get, api } from './api'
import ar from '@/locales/ar.json'

/**
 * Screen language. The English text in the code is the key, so English needs no
 * file and anything not yet translated simply stays in English. Arabic lives in
 * src/locales/ar.json (a draft until an Arabic speaker checks it).
 *
 * The school picks a language for everyone; each person can pick their own, which
 * wins. Arabic also turns the layout right to left, which needs one app restart.
 * Students use /student/language, parents /guardian/language (see languageBase).
 */
export type Lang = 'en' | 'ar'
export interface LanguageInfo {
  language: Lang
  mine: Lang | null
  school: Lang
  canChangeSchool: boolean
}

const KEY = 'schola.language'
const RELOADED_AT = 'schola.language.reloadedAt'

void i18n.use(initReactI18next).init({
  resources: { ar: { translation: ar } },
  lng: 'en',
  fallbackLng: 'en',
  keySeparator: false,
  nsSeparator: false,
  interpolation: { escapeValue: false },
  returnEmptyString: false,
  react: { useSuspense: false },
  initAsync: false,
})

export default i18n

/** Translate an English phrase (it is its own key). Untranslated phrases stay English. */
export const tr = (key: string, vars?: Record<string, unknown>): string => i18n.t(key, vars as never) as unknown as string

const isLang = (v: unknown): v is Lang => v === 'en' || v === 'ar'

/** Switch the words now, and set the layout direction for the next start. Returns true if a restart is needed. */
function apply(lang: Lang): boolean {
  void i18n.changeLanguage(lang)
  const rtl = lang === 'ar'
  // Only right to left when Arabic is chosen in Schola, so a phone set to Arabic doesn't flip the English app.
  I18nManager.allowRTL(rtl)
  I18nManager.forceRTL(rtl)
  return I18nManager.isRTL !== rtl
}

async function restart() {
  await AsyncStorage.setItem(RELOADED_AT, String(Date.now())).catch(() => undefined)
  try {
    await Updates.reloadAsync()
  } catch {
    // Development builds can't use expo-updates.
    DevSettings.reload()
  }
}

/** Called once when the app starts: the language saved on this phone. */
export async function loadLanguage(): Promise<Lang> {
  const saved = await AsyncStorage.getItem(KEY).catch(() => null)
  const lang: Lang = isLang(saved) ? saved : 'en'
  if (apply(lang)) {
    // The direction changes only after a restart. Do it once, never in a loop.
    const last = Number(await AsyncStorage.getItem(RELOADED_AT).catch(() => 0)) || 0
    if (Date.now() - last > 60_000) await restart()
  }
  return lang
}

/** Keep this phone, apply, and restart (after a word to the user) if the direction changed. */
async function switchTo(lang: Lang, ask: boolean) {
  await AsyncStorage.setItem(KEY, lang).catch(() => undefined)
  if (!apply(lang)) return
  if (!ask) return restart()
  Alert.alert(
    i18n.t('Restart Schola'),
    i18n.t('The app will close and open again to finish switching the language.'),
    [{ text: i18n.t('Restart now'), onPress: () => void restart() }],
    { cancelable: false },
  )
}

/** The API prefix for the signed-in person. */
export const languageBase = (role: 'STUDENT' | 'GUARDIAN' | null | undefined) => (role === 'STUDENT' ? '/student' : '/guardian')

/** After sign-in: follow what the server says (the school may have changed its language). */
export async function syncLanguage(base: string) {
  try {
    const info = await get<LanguageInfo>(`${base}/language`)
    if (isLang(info.language) && info.language !== i18n.language) await switchTo(info.language, true)
  } catch {
    // Offline or an older server: keep what this phone has.
  }
}

export const fetchLanguage = (base: string) => get<LanguageInfo>(`${base}/language`)

/** Pick a language for yourself, or null to follow the school. */
export async function setMyLanguage(base: string, mine: Lang | null): Promise<LanguageInfo> {
  const info = (await api.put(`${base}/language`, { mine })).data.data as LanguageInfo
  await switchTo(info.language, true)
  return info
}
