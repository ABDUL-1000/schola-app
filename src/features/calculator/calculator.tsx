import { useState, type Dispatch, type SetStateAction } from 'react'
import { Pressable, Text, View } from 'react-native'
import { CALC_KEYS, exprText, formatNumber, initCalc, keyLabel, preview, pressKey, reuseHistory, type CalcKey, type CalcState } from './calc-engine'
import { useColors } from '@/core/ui'
import { fonts, radius, space } from '@/core/theme'
import { tr } from '@/core/i18n'

export { initCalc } from './calc-engine'
export type { CalcState } from './calc-engine'

/**
 * Scientific calculator. All the maths runs on the phone, so it works with no internet.
 * `showHistory` lists past answers under the keys (tap one to use it again).
 * Pass `state` and `setState` to keep the sum while the calculator is hidden (e.g. in a sheet).
 */
export function ScientificCalculator({ showHistory = false, compact = false, state, setState }: { showHistory?: boolean; compact?: boolean; state?: CalcState; setState?: Dispatch<SetStateAction<CalcState>> }) {
  const c = useColors()
  const [own, setOwn] = useState<CalcState>(() => initCalc())
  const s = state ?? own
  const setS = setState ?? setOwn
  const press = (id: string) => setS((p) => pressKey(p, id))
  const live = preview(s)
  const keyH = compact ? 40 : 52

  const look = (k: CalcKey) => {
    if (k.kind === 'eq') return { bg: c.primary, fg: c.white }
    if (k.id === '2nd' && s.second) return { bg: c.primary, fg: c.white }
    if (k.kind === 'op') return { bg: c.primarySoft, fg: c.primary }
    if (k.kind === 'num') return { bg: c.card, fg: c.text }
    return { bg: c.appBg, fg: k.id === 'ac' ? c.danger : s.second && k.alt ? c.primary : c.text }
  }

  return (
    // Calculators read left to right, also in Arabic.
    <View style={{ gap: space(3), direction: 'ltr' }}>
      <View style={{ backgroundColor: c.card, borderRadius: radius.lg, padding: space(3), borderWidth: 1, borderColor: c.border, gap: 2 }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
          <Text style={{ fontFamily: fonts.semibold, fontSize: 11, color: c.muted }}>
            {s.angle}
            {s.second ? ' · 2nd' : ''}
          </Text>
          <Text style={{ fontFamily: fonts.medium, fontSize: 11, color: c.muted }}>{s.ans !== 0 ? `Ans = ${formatNumber(s.ans)}` : ''}</Text>
        </View>
        <Text style={{ fontFamily: fonts.regular, fontSize: 16, color: c.muted, textAlign: 'right', minHeight: 22 }}>{exprText(s.toks) || '0'}</Text>
        <Text accessibilityLiveRegion="polite" adjustsFontSizeToFit numberOfLines={1} style={{ fontFamily: fonts.semibold, fontSize: s.error ? 14 : 28, color: s.error ? c.danger : s.shown !== null ? c.text : c.muted, textAlign: 'right', minHeight: 36 }}>
          {s.error ? tr(s.error) : s.shown !== null ? `= ${s.shown}` : live}
        </Text>
      </View>

      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space(1.5) }}>
        {CALC_KEYS.map((k) => {
          const { bg, fg } = look(k)
          return (
            <Pressable
              key={k.id}
              onPress={() => press(k.id)}
              accessibilityRole="button"
              accessibilityLabel={keyLabel(k, s)}
              style={({ pressed }) => ({
                width: '18.4%',
                height: keyH,
                borderRadius: radius.md,
                backgroundColor: bg,
                borderWidth: k.kind === 'num' ? 1 : 0,
                borderColor: c.border,
                alignItems: 'center',
                justifyContent: 'center',
                opacity: pressed ? 0.6 : 1,
              })}
            >
              <Text style={{ fontFamily: k.kind === 'fn' || k.kind === 'ctl' ? fonts.medium : fonts.semibold, fontSize: k.kind === 'ctl' ? 13 : k.kind === 'fn' ? 15 : 19, color: fg }}>{keyLabel(k, s)}</Text>
            </Pressable>
          )
        })}
      </View>

      {showHistory ? (
        <View style={{ backgroundColor: c.card, borderRadius: radius.lg, padding: space(3), borderWidth: 1, borderColor: c.border, gap: space(1) }}>
          <Text style={{ fontFamily: fonts.semibold, fontSize: 12, color: c.muted, textAlign: 'left' }}>{tr('History')}</Text>
          {s.history.length === 0 ? (
            <Text style={{ fontFamily: fonts.regular, fontSize: 12, color: c.muted, textAlign: 'left' }}>{tr('No sums yet')}</Text>
          ) : (
            s.history.map((h, i) => (
              <Pressable key={i} onPress={() => setS((p) => reuseHistory(p, h))} style={({ pressed }) => ({ paddingVertical: space(1), opacity: pressed ? 0.6 : 1 })}>
                <Text style={{ fontFamily: fonts.regular, fontSize: 13, color: c.muted, textAlign: 'right' }}>
                  {h.expr} = <Text style={{ fontFamily: fonts.semibold, color: c.text }}>{h.result}</Text>
                </Text>
              </Pressable>
            ))
          )}
        </View>
      ) : null}
    </View>
  )
}
