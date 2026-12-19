import { useState } from 'react'
import { Pressable, View } from 'react-native'
import { router } from 'expo-router'
import { useQueryClient } from '@tanstack/react-query'
import { errorText } from '@/core/api'
import { Button, Card, Field, Notice, PageHeader, Screen, Txt, useColors } from '@/core/ui'
import { radius, space } from '@/core/theme'
import { linkChild } from '@/features/school/api'

import { tr } from '@/core/i18n'
const RELATIONSHIPS = ['Mother', 'Father', 'Guardian', 'Other']

/** Link a child with the code the school gives parents. */
export default function LinkChild() {
  const c = useColors()
  const qc = useQueryClient()
  const [code, setCode] = useState('')
  const [relationship, setRelationship] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const submit = async () => {
    setError(null)
    setBusy(true)
    try {
      await linkChild(code, relationship ?? undefined)
      await qc.invalidateQueries({ queryKey: ['guardian', 'children'] })
      router.back()
    } catch (e) {
      setError(errorText(e, "Couldn't link this child. Check the code and try again."))
    }
    setBusy(false)
  }

  return (
    <Screen>
      <PageHeader title={tr('Link a child')} onBack={() => router.back()} />
      <Card style={{ gap: space(3) }}>
        <Txt tone="muted">{tr('Ask the school for your child\'s link code, or find it in your child\'s student portal under Settings. Children whose school has your email address are added automatically.')}</Txt>
        <Field label={tr('Link code')} value={code} onChangeText={setCode} autoCapitalize="characters" autoCorrect={false} placeholder="e.g. 1A2B3C4D" />
        <Txt weight="semibold">{tr('You are their…')}</Txt>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space(2) }}>
          {RELATIONSHIPS.map((r) => {
            const on = relationship === r
            return (
              <Pressable
                key={r}
                onPress={() => setRelationship(on ? null : r)}
                accessibilityRole="button"
                accessibilityState={{ selected: on }}
                style={{ paddingVertical: space(2), paddingHorizontal: space(3.5), borderRadius: radius.pill, borderWidth: 1.5, borderColor: on ? c.primary : c.border, backgroundColor: on ? c.primarySoft : 'transparent' }}
              >
                <Txt weight={on ? 'semibold' : undefined} style={{ color: on ? c.primary : c.text }}>
                  {r}
                </Txt>
              </Pressable>
            )
          })}
        </View>
        {error ? <Notice tone="danger" text={error} /> : null}
        <Button title={tr('Link child')} onPress={submit} loading={busy} disabled={!code.trim()} />
      </Card>
    </Screen>
  )
}
