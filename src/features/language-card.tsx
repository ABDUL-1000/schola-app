import { useState } from 'react'
import { ActivityIndicator, Alert, Pressable, View } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { errorText } from '@/core/api'
import { useAuth } from '@/core/auth'
import { fetchLanguage, languageBase, setMyLanguage, tr } from '@/core/i18n'
import type { Lang } from '@/core/i18n'
import { Card, Notice, Txt, useColors } from '@/core/ui'
import { space } from '@/core/theme'

type Choice = Lang | 'school'
const NAME: Record<Lang, string> = { en: 'English', ar: 'العربية (Arabic)' }

/** Screen language: same as the school, English, or Arabic. Follows the person to the website too. */
export function LanguageCard() {
  const c = useColors()
  const { role } = useAuth()
  const base = languageBase(role)
  const qc = useQueryClient()
  const info = useQuery({ queryKey: ['language', base], queryFn: () => fetchLanguage(base) })
  const [busy, setBusy] = useState<Choice | null>(null)

  if (info.isLoading) return <Card><ActivityIndicator color={c.primary} /></Card>
  if (info.error || !info.data) return <Notice tone="danger" text={errorText(info.error, tr('Could not load your language. Check your connection.'))} />

  const current: Choice = info.data.mine ?? 'school'
  const options: { value: Choice; label: string; hint: string }[] = [
    { value: 'school', label: tr('Same as the school'), hint: tr('The school uses {{language}}', { language: NAME[info.data.school] }) },
    { value: 'en', label: 'English', hint: tr('Always English') },
    { value: 'ar', label: 'العربية', hint: tr('Always Arabic, right to left') },
  ]

  const pick = async (v: Choice) => {
    if (v === current || busy) return
    setBusy(v)
    try {
      const next = await setMyLanguage(base, v === 'school' ? null : v)
      qc.setQueryData(['language', base], next)
    } catch (e) {
      Alert.alert(tr('Could not change the language'), errorText(e))
    } finally {
      setBusy(null)
    }
  }

  return (
    <Card style={{ padding: 0, gap: 0 }}>
      <View style={{ padding: space(4), paddingBottom: space(2) }}>
        <Txt variant="title">{tr('Language')}</Txt>
      </View>
      {options.map((o) => {
        const on = o.value === current
        return (
          <Pressable
            key={o.value}
            onPress={() => void pick(o.value)}
            accessibilityRole="radio"
            accessibilityState={{ checked: on }}
            style={({ pressed }) => [{ flexDirection: 'row', alignItems: 'center', gap: space(3), padding: space(4), borderTopWidth: 1, borderTopColor: c.border }, pressed && { opacity: 0.7 }]}
          >
            <Ionicons name={o.value === 'school' ? 'school-outline' : 'language-outline'} size={22} color={on ? c.primary : c.muted} />
            <View style={{ flex: 1 }}>
              <Txt weight={on ? 'semibold' : 'medium'}>{o.label}</Txt>
              <Txt variant="small" tone="muted">{o.hint}</Txt>
            </View>
            {busy === o.value ? <ActivityIndicator color={c.primary} /> : <Ionicons name={on ? 'radio-button-on' : 'radio-button-off'} size={22} color={on ? c.primary : c.muted} />}
          </Pressable>
        )
      })}
    </Card>
  )
}
