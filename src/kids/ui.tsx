import type { ReactNode } from 'react'
import { Pressable, Text, View } from 'react-native'
import type { StyleProp, TextStyle, ViewStyle } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { DEPTH, kidColors, kidFonts, kidRadius, kidShadow, kidSize, tone } from './theme'
import type { Tone } from './theme'

import { tr } from '@/core/i18n'
/** Kids mode building blocks: chunky raised buttons, big round text, speech bubbles. */

export function KidText({ children, size = 'body', weight = 'semibold', color = kidColors.ink, style, center }: { children: ReactNode; size?: keyof typeof kidSize; weight?: keyof typeof kidFonts; color?: string; style?: StyleProp<TextStyle>; center?: boolean }) {
  return <Text style={[{ fontFamily: kidFonts[weight], fontSize: kidSize[size], lineHeight: Math.round(kidSize[size] * 1.25), color, textAlign: center ? 'center' : undefined }, style]}>{children}</Text>
}

/**
 * A raised "3D" tile: the face sits on a darker slab and sinks into it when pressed.
 * Used for buttons, lesson stops and answer choices.
 */
export function Raised({ children, color = 'sun', onPress, disabled, radius = kidRadius.lg, style, faceStyle, label }: { children: ReactNode; color?: Tone; onPress?: () => void; disabled?: boolean; radius?: number; style?: StyleProp<ViewStyle>; faceStyle?: StyleProp<ViewStyle>; label?: string }) {
  const { face, depth } = tone(color)
  return (
    <Pressable onPress={onPress} disabled={disabled || !onPress} accessibilityRole={onPress ? 'button' : undefined} accessibilityLabel={label} style={[{ borderRadius: radius, backgroundColor: depth }, kidShadow, style]}>
      {({ pressed }) => (
        <View style={[{ borderRadius: radius, backgroundColor: face, marginTop: pressed ? DEPTH : 0, marginBottom: pressed ? 0 : DEPTH, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }, faceStyle]}>
          {/* Shine across the top half, for the rounded look */}
          <View pointerEvents="none" style={{ position: 'absolute', top: 4, left: 10, right: 10, height: '40%', borderRadius: radius, backgroundColor: '#FFFFFF', opacity: 0.22 }} />
          {children}
        </View>
      )}
    </Pressable>
  )
}

/** A big raised button with a word on it. */
export function KidButton({ title, onPress, color = 'leaf', icon }: { title: string; onPress: () => void; color?: Tone; icon?: keyof typeof Ionicons.glyphMap }) {
  return (
    <Raised color={color} onPress={onPress} label={title} faceStyle={{ minHeight: 64, paddingHorizontal: 28, flexDirection: 'row', gap: 10 }}>
      {icon ? <Ionicons name={icon} size={26} color={kidColors.white} /> : null}
      <KidText size="subtitle" weight="bold" color={kidColors.white}>
        {title}
      </KidText>
    </Raised>
  )
}

/** Round back button for the top corner. */
export function BackButton({ onPress }: { onPress: () => void }) {
  return (
    <Raised color="locked" onPress={onPress} radius={kidRadius.pill} label={tr('Go back')} faceStyle={{ width: 56, height: 56, backgroundColor: kidColors.white }}>
      <Ionicons name="arrow-back" size={28} color={kidColors.ink} />
    </Raised>
  )
}

/** What a guide says. The tail points at the guide on the given side. */
export function Bubble({ text, side = 'left' }: { text: string; side?: 'left' | 'right' }) {
  return (
    <View style={[{ backgroundColor: kidColors.white, borderRadius: kidRadius.md, paddingVertical: 12, paddingHorizontal: 16, maxWidth: 320 }, kidShadow]}>
      <KidText size="body" weight="medium">
        {text}
      </KidText>
      <View
        style={{
          position: 'absolute',
          bottom: 14,
          [side]: -10,
          width: 20,
          height: 20,
          backgroundColor: kidColors.white,
          transform: [{ rotate: '45deg' }],
        }}
      />
    </View>
  )
}

/** Row of up to three stars earned on a lesson. */
export function Stars({ count, size = 16 }: { count: number; size?: number }) {
  return (
    <View style={{ flexDirection: 'row', gap: 2 }}>
      {[0, 1, 2].map((i) => (
        <Ionicons key={i} name={i < count ? 'star' : 'star-outline'} size={size} color={i < count ? kidColors.star : kidColors.lockedDepth} />
      ))}
    </View>
  )
}
