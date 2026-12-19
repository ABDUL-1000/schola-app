import { useState } from 'react'
import type { ReactNode } from 'react'
import { Ionicons } from '@expo/vector-icons'
import { ActivityIndicator, Pressable, RefreshControl, StyleSheet, Text, TextInput, View, useColorScheme } from 'react-native'
import type { StyleProp, TextInputProps, TextStyle, ViewStyle } from 'react-native'
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context'
import { KeyboardAwareScrollView, useKeyboardState } from 'react-native-keyboard-controller'
import { rtlStyle, textOfChildren, flipX } from './rtl'
import { colors as light, darkColors, fonts, radius, shadow, size, space } from './theme'

import { tr } from '@/core/i18n'
/** Small UI kit shared by the Schola apps (light and dark). */

export const useColors = () => (useColorScheme() === 'dark' ? darkColors : light)

type Tone = 'default' | 'muted' | 'primary' | 'success' | 'warning' | 'danger'
type Variant = 'display' | 'title' | 'subtitle' | 'body' | 'small'

export function Txt({ children, variant = 'body', tone = 'default', weight, style, numberOfLines }: { children: ReactNode; variant?: Variant; tone?: Tone; weight?: keyof typeof fonts; style?: StyleProp<TextStyle>; numberOfLines?: number }) {
  const c = useColors()
  const color = tone === 'default' ? c.text : tone === 'muted' ? c.muted : c[tone]
  const w = weight ?? (variant === 'display' || variant === 'title' ? 'semibold' : 'regular')
  return (
    // Text that starts in Arabic reads right to left, even on an English screen.
    <Text numberOfLines={numberOfLines} style={[{ color, fontFamily: fonts[w], fontSize: size[variant], lineHeight: Math.round(size[variant] * 1.45) }, rtlStyle(textOfChildren(children)), style]}>
      {children}
    </Text>
  )
}

/**
 * Space to leave under the last thing on screen for the phone's own buttons or gesture bar
 * (the app draws edge to edge). None while the keyboard is up: it covers that area anyway.
 */
export function useBottomSpace(extra = 0) {
  const { bottom } = useSafeAreaInsets()
  const keyboard = useKeyboardState((k) => k.isVisible)
  return extra + (keyboard ? 0 : bottom)
}

export function Screen({ children, scroll = true, refreshing, onRefresh, padded = true, edges = ['top'] }: { children: ReactNode; scroll?: boolean; refreshing?: boolean; onRefresh?: () => void; padded?: boolean; edges?: ('top' | 'bottom')[] }) {
  const c = useColors()
  const pad = padded ? { padding: space(4), gap: space(3) } : undefined
  const bottomSpace = useBottomSpace()
  return (
    <SafeAreaView edges={edges} style={{ flex: 1, backgroundColor: c.appBg }}>
      {scroll ? (
        // Keyboard-aware: a focused field is scrolled up above the keyboard.
        <KeyboardAwareScrollView bottomOffset={space(6)} keyboardShouldPersistTaps="handled" contentContainerStyle={[pad, { paddingBottom: space(10) + (edges.includes('bottom') ? 0 : bottomSpace) }]} refreshControl={onRefresh ? <RefreshControl refreshing={!!refreshing} onRefresh={onRefresh} tintColor={c.primary} /> : undefined}>
          {children}
        </KeyboardAwareScrollView>
      ) : (
        <View style={[{ flex: 1 }, pad]}>{children}</View>
      )}
    </SafeAreaView>
  )
}

export function Card({ children, style, onPress }: { children: ReactNode; style?: StyleProp<ViewStyle>; onPress?: () => void }) {
  const c = useColors()
  const base = [{ backgroundColor: c.card, borderRadius: radius.lg, padding: space(4), gap: space(2) }, shadow, style]
  return onPress ? (
    <Pressable onPress={onPress} style={({ pressed }) => [...base, pressed && { opacity: 0.85 }]}>
      {children}
    </Pressable>
  ) : (
    <View style={base}>{children}</View>
  )
}

export function Button({ title, onPress, loading, disabled, variant = 'primary', icon, style }: { title: string; onPress: () => void; loading?: boolean; disabled?: boolean; variant?: 'primary' | 'outline' | 'ghost' | 'danger'; icon?: ReactNode; style?: StyleProp<ViewStyle> }) {
  const c = useColors()
  const bg = variant === 'primary' ? c.primary : variant === 'danger' ? c.danger : 'transparent'
  const fg = variant === 'primary' || variant === 'danger' ? c.white : variant === 'outline' ? c.text : c.primary
  const off = disabled || loading
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      disabled={off}
      style={({ pressed }) => [
        { minHeight: 46, borderRadius: radius.md, paddingHorizontal: space(4), alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: space(2), backgroundColor: bg },
        variant === 'outline' && { borderWidth: 1, borderColor: c.border, backgroundColor: c.card },
        (pressed || off) && { opacity: off ? 0.5 : 0.85 },
        style,
      ]}
    >
      {loading ? <ActivityIndicator color={fg} /> : icon}
      <Text style={{ color: fg, fontFamily: fonts.semibold, fontSize: size.subtitle }}>{title}</Text>
    </Pressable>
  )
}

export function Field({ label, error, ...props }: TextInputProps & { label: string; error?: string }) {
  const c = useColors()
  return (
    <View style={{ gap: space(1.5) }}>
      <Txt variant="small" weight="medium" tone="muted">
        {label}
      </Txt>
      <TextInput
        placeholderTextColor={c.muted}
        {...props}
        // 16px stops iOS zooming into the field.
        style={[{ minHeight: 48, borderRadius: radius.md, borderWidth: 1, borderColor: error ? c.danger : c.border, backgroundColor: c.card, color: c.text, paddingHorizontal: space(3.5), fontFamily: fonts.regular, fontSize: 16 }, rtlStyle(props.value), props.style]}
      />
      {error ? (
        <Txt variant="small" tone="danger">
          {error}
        </Txt>
      ) : null}
    </View>
  )
}

/** A password field with an eye button to show or hide what was typed. */
export function PasswordField({ label, error, ...props }: Omit<TextInputProps, 'secureTextEntry'> & { label: string; error?: string }) {
  const c = useColors()
  const [shown, setShown] = useState(false)
  return (
    <View>
      <Field label={label} error={error} autoCapitalize="none" autoCorrect={false} {...props} secureTextEntry={!shown} style={[{ paddingRight: 48 }, props.style]} />
      <Pressable
        onPress={() => setShown((s) => !s)}
        accessibilityRole="button"
        accessibilityLabel={shown ? tr('Hide password') : tr('Show password')}
        hitSlop={8}
        // Sits over the input (below the label), whatever the error line does.
        style={{ position: 'absolute', right: 0, top: Math.round(size.small * 1.45) + space(1.5), width: 48, height: 48, alignItems: 'center', justifyContent: 'center' }}
      >
        <Ionicons name={shown ? 'eye-off-outline' : 'eye-outline'} size={20} color={c.muted} />
      </Pressable>
    </View>
  )
}

export function Badge({ label, tone = 'primary' }: { label: string; tone?: 'primary' | 'success' | 'warning' | 'danger' | 'muted' }) {
  const c = useColors()
  const map = { primary: [c.primarySoft, c.primary], success: [c.successSoft, c.success], warning: [c.warningSoft, c.warning], danger: [c.dangerSoft, c.danger], muted: [c.border, c.muted] } as const
  const [bg, fg] = map[tone]
  return (
    <View style={{ alignSelf: 'flex-start', backgroundColor: bg, borderRadius: radius.pill, paddingHorizontal: space(2.5), paddingVertical: 2 }}>
      <Text style={{ color: fg, fontFamily: fonts.semibold, fontSize: size.small }}>{label}</Text>
    </View>
  )
}

export function Loading({ label }: { label?: string }) {
  const c = useColors()
  return (
    <View style={styles.center}>
      <ActivityIndicator color={c.primary} size="large" />
      {label ? <Txt tone="muted">{label}</Txt> : null}
    </View>
  )
}

export function Empty({ title, text, icon }: { title: string; text?: string; icon?: ReactNode }) {
  return (
    <View style={[styles.center, { paddingVertical: space(12), gap: space(2) }]}>
      {icon}
      <Txt variant="subtitle" weight="semibold">
        {title}
      </Txt>
      {text ? (
        <Txt tone="muted" style={{ textAlign: 'center' }}>
          {text}
        </Txt>
      ) : null}
    </View>
  )
}

export function Notice({ text, tone = 'warning' }: { text: string; tone?: 'warning' | 'danger' | 'success' | 'primary' }) {
  const c = useColors()
  const bg = tone === 'warning' ? c.warningSoft : tone === 'danger' ? c.dangerSoft : tone === 'success' ? c.successSoft : c.primarySoft
  return (
    <View style={{ backgroundColor: bg, borderRadius: radius.md, padding: space(3) }}>
      <Txt tone={tone}>{text}</Txt>
    </View>
  )
}

const styles = StyleSheet.create({ center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12 } })

/** Top of an inner screen: back arrow, title, and an optional action on the right. */
export function PageHeader({ title, subtitle, right, onBack }: { title: string; subtitle?: string; right?: ReactNode; onBack?: () => void }) {
  const c = useColors()
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: space(2), marginBottom: space(1) }}>
      {onBack ? (
        <Pressable onPress={onBack} accessibilityRole="button" accessibilityLabel={tr('Back')} hitSlop={10}>
          <Ionicons name="chevron-back" size={26} color={c.text} style={flipX} />
        </Pressable>
      ) : null}
      <View style={{ flex: 1 }}>
        <Txt variant="display" weight="semibold" numberOfLines={1}>
          {title}
        </Txt>
        {subtitle ? (
          <Txt tone="muted" numberOfLines={1}>
            {subtitle}
          </Txt>
        ) : null}
      </View>
      {right}
    </View>
  )
}

/** A tappable row with an icon, a title, an optional line under it, and a chevron. */
export function RowLink({ icon, title, text, onPress, tone = 'primary', right }: { icon: keyof typeof Ionicons.glyphMap; title: string; text?: string; onPress: () => void; tone?: 'primary' | 'success' | 'warning' | 'danger'; right?: ReactNode }) {
  const c = useColors()
  const soft = { primary: c.primarySoft, success: c.successSoft, warning: c.warningSoft, danger: c.dangerSoft }[tone]
  return (
    <Card onPress={onPress} style={{ flexDirection: 'row', alignItems: 'center', gap: space(3) }}>
      <View style={{ width: 40, height: 40, borderRadius: radius.md, backgroundColor: soft, alignItems: 'center', justifyContent: 'center' }}>
        <Ionicons name={icon} size={22} color={c[tone]} />
      </View>
      <View style={{ flex: 1, gap: 2 }}>
        <Txt weight="semibold">{title}</Txt>
        {text ? (
          <Txt variant="small" tone="muted" numberOfLines={2}>
            {text}
          </Txt>
        ) : null}
      </View>
      {right}
      <Ionicons name="chevron-forward" size={18} color={c.muted} style={flipX} />
    </Card>
  )
}

/** "₦12,500" (kobo shown only when there are any). */
export const naira = (n: number | null | undefined) => `₦${Number(n || 0).toLocaleString('en-NG', { maximumFractionDigits: 2 })}`
