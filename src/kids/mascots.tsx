import { useEffect, useState } from 'react'
import { AccessibilityInfo, Animated, Easing } from 'react-native'
import Svg, { Circle, Defs, Ellipse, G, Path, RadialGradient, Stop } from 'react-native-svg'

import { tr } from '@/core/i18n'
/**
 * The Kids mode guides, drawn in code (tiny, sharp at any size, easy to animate):
 *  - Tobi the tortoise: letter sounds and words (slow and steady, like Ijapa in our stories).
 *  - Kiki the monkey: numbers and counting.
 *  - Ada the owl: reading and stories.
 * Each has four moods, used by the lesson player's reactions:
 *  happy (default), cheer (right answer), think (waiting / hint), oops (wrong answer).
 * Shading uses soft radial gradients and a highlight so they look rounded ("3D")
 * without real 3D models.
 */

export type MascotName = 'tobi' | 'kiki' | 'ada'
export type Mood = 'happy' | 'cheer' | 'think' | 'oops'

export const MASCOTS: Record<MascotName, { name: string; animal: string }> = {
  tobi: { name: 'Tobi', animal: 'tortoise' },
  kiki: { name: 'Kiki', animal: 'monkey' },
  ada: { name: 'Ada', animal: 'owl' },
}

export function Mascot({ name, mood = 'happy', size = 160, still = false }: { name: MascotName; mood?: Mood; size?: number; still?: boolean }) {
  const [bob] = useState(() => new Animated.Value(0))
  const [jump] = useState(() => new Animated.Value(0))

  // Gentle idle bob, unless the phone asks for reduced motion.
  useEffect(() => {
    if (still) return
    let loop: Animated.CompositeAnimation | null = null
    void AccessibilityInfo.isReduceMotionEnabled().then((reduce) => {
      if (reduce) return
      loop = Animated.loop(
        Animated.sequence([
          Animated.timing(bob, { toValue: 1, duration: 1400, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
          Animated.timing(bob, { toValue: 0, duration: 1400, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
        ]),
      )
      loop.start()
    })
    return () => loop?.stop()
  }, [bob, still])

  // A happy hop when cheering, a little shake for "oops".
  useEffect(() => {
    if (still || (mood !== 'cheer' && mood !== 'oops')) return
    jump.setValue(0)
    Animated.timing(jump, { toValue: 1, duration: mood === 'cheer' ? 600 : 450, easing: Easing.out(Easing.quad), useNativeDriver: true }).start()
  }, [mood, jump, still])

  const translateY = Animated.add(
    bob.interpolate({ inputRange: [0, 1], outputRange: [0, -size * 0.03] }),
    mood === 'cheer' ? jump.interpolate({ inputRange: [0, 0.4, 1], outputRange: [0, -size * 0.18, 0] }) : 0,
  )
  const rotate = mood === 'oops' ? jump.interpolate({ inputRange: [0, 0.25, 0.5, 0.75, 1], outputRange: ['0deg', '-6deg', '6deg', '-3deg', '0deg'] }) : '0deg'

  const Body = name === 'tobi' ? Tobi : name === 'kiki' ? Kiki : Ada
  return (
    <Animated.View style={{ width: size, height: size, transform: [{ translateY }, { rotate }] }} accessibilityLabel={tr('{{name}} the {{animal}}', { name: MASCOTS[name].name, animal: MASCOTS[name].animal })}>
      <Svg width={size} height={size} viewBox="0 0 200 200">
        <Body mood={mood} />
      </Svg>
    </Animated.View>
  )
}

/** Soft ground shadow under every character. */
const Shadow = () => <Ellipse cx={100} cy={188} rx={58} ry={8} fill="#2B2350" opacity={0.12} />

/** A rounded-look fill: light at the top-left, darker at the bottom-right. */
function Shade({ id, light, dark }: { id: string; light: string; dark: string }) {
  return (
    <RadialGradient id={id} cx="35%" cy="30%" r="75%">
      <Stop offset="0" stopColor={light} />
      <Stop offset="1" stopColor={dark} />
    </RadialGradient>
  )
}

/** Eyes and mouth. (x, y) is the point between the eyes. */
function Face({ x, y, gap = 30, eye = 11, mood, mouth = true, mouthY = 24 }: { x: number; y: number; gap?: number; eye?: number; mood: Mood; mouth?: boolean; mouthY?: number }) {
  const ink = '#2B2350'
  const look = mood === 'think' ? { dx: 3, dy: -4 } : { dx: 1, dy: 1 }
  const eyes = [x - gap / 2, x + gap / 2].map((ex, i) =>
    mood === 'cheer' ? (
      // Happy closed eyes: ^ ^
      <Path key={i} d={`M ${ex - eye * 0.8} ${y + 3} Q ${ex} ${y - eye} ${ex + eye * 0.8} ${y + 3}`} stroke={ink} strokeWidth={4.5} strokeLinecap="round" fill="none" />
    ) : (
      <G key={i}>
        <Circle cx={ex} cy={y} r={eye} fill="#FFFFFF" />
        <Circle cx={ex + look.dx} cy={y + look.dy} r={eye * 0.58} fill={ink} />
        <Circle cx={ex + look.dx + eye * 0.22} cy={y + look.dy - eye * 0.25} r={eye * 0.2} fill="#FFFFFF" />
      </G>
    ),
  )
  const my = y + mouthY
  const mouthShape =
    mood === 'cheer' ? (
      <G>
        <Path d={`M ${x - 13} ${my - 3} Q ${x} ${my + 18} ${x + 13} ${my - 3} Z`} fill={ink} />
        <Ellipse cx={x} cy={my + 7} rx={6} ry={3.5} fill="#FF7A8A" />
      </G>
    ) : mood === 'oops' ? (
      <Ellipse cx={x} cy={my + 2} rx={5} ry={6} fill={ink} />
    ) : mood === 'think' ? (
      <Path d={`M ${x - 6} ${my + 1} Q ${x + 3} ${my + 6} ${x + 10} ${my - 3}`} stroke={ink} strokeWidth={4} strokeLinecap="round" fill="none" />
    ) : (
      <Path d={`M ${x - 12} ${my - 1} Q ${x} ${my + 11} ${x + 12} ${my - 1}`} stroke={ink} strokeWidth={4.5} strokeLinecap="round" fill="none" />
    )
  return (
    <G>
      {/* Rosy cheeks */}
      <Ellipse cx={x - gap / 2 - eye * 0.6} cy={y + eye + 6} rx={7} ry={4.5} fill="#FF8FA3" opacity={0.55} />
      <Ellipse cx={x + gap / 2 + eye * 0.6} cy={y + eye + 6} rx={7} ry={4.5} fill="#FF8FA3" opacity={0.55} />
      {/* Raised brows for "oops" */}
      {mood === 'oops' ? (
        <G>
          <Path d={`M ${x - gap / 2 - 8} ${y - eye - 6} Q ${x - gap / 2} ${y - eye - 12} ${x - gap / 2 + 8} ${y - eye - 7}`} stroke={ink} strokeWidth={3.5} strokeLinecap="round" fill="none" />
          <Path d={`M ${x + gap / 2 - 8} ${y - eye - 7} Q ${x + gap / 2} ${y - eye - 12} ${x + gap / 2 + 8} ${y - eye - 6}`} stroke={ink} strokeWidth={3.5} strokeLinecap="round" fill="none" />
        </G>
      ) : null}
      {eyes}
      {mouth ? mouthShape : null}
    </G>
  )
}

/** Tobi the tortoise: patterned shell, round green head on top. */
function Tobi({ mood }: { mood: Mood }) {
  return (
    <G>
      <Defs>
        <Shade id="tobiShell" light="#E3A869" dark="#9A5B26" />
        <Shade id="tobiSkin" light="#B6EE8F" dark="#5CB338" />
      </Defs>
      <Shadow />
      {/* Feet */}
      <Ellipse cx={58} cy={176} rx={20} ry={12} fill="#6FC248" />
      <Ellipse cx={142} cy={176} rx={20} ry={12} fill="#6FC248" />
      {/* Shell */}
      <Path d="M 28 172 Q 26 96 100 92 Q 174 96 172 172 Z" fill="url(#tobiShell)" />
      <Path d="M 28 172 L 172 172" stroke="#7A4519" strokeWidth={6} strokeLinecap="round" />
      {[
        [100, 130],
        [70, 145],
        [130, 145],
        [72, 117],
        [128, 117],
      ].map(([x, y], i) => (
        <Path key={i} d={`M ${x - 12} ${y} L ${x - 6} ${y - 11} L ${x + 6} ${y - 11} L ${x + 12} ${y} L ${x + 6} ${y + 11} L ${x - 6} ${y + 11} Z`} fill="#F2C38A" opacity={0.55} />
      ))}
      {/* Head */}
      <Circle cx={100} cy={70} r={46} fill="url(#tobiSkin)" />
      <Ellipse cx={84} cy={48} rx={14} ry={8} fill="#FFFFFF" opacity={0.35} />
      <Face x={100} y={66} gap={34} eye={12} mood={mood} mouthY={22} />
    </G>
  )
}

/** Kiki the monkey: big ears, peach face, curly tail. */
function Kiki({ mood }: { mood: Mood }) {
  return (
    <G>
      <Defs>
        <Shade id="kikiFur" light="#C98955" dark="#7A4520" />
        <Shade id="kikiFace" light="#FFE3C4" dark="#E9B98A" />
      </Defs>
      <Shadow />
      {/* Tail */}
      <Path d="M 140 160 Q 190 150 178 112 Q 170 92 154 104" stroke="#8C5428" strokeWidth={10} strokeLinecap="round" fill="none" />
      {/* Body and feet */}
      <Ellipse cx={100} cy={160} rx={42} ry={30} fill="url(#kikiFur)" />
      <Ellipse cx={100} cy={164} rx={24} ry={18} fill="#F5CFA6" />
      <Ellipse cx={72} cy={184} rx={16} ry={8} fill="#8C5428" />
      <Ellipse cx={128} cy={184} rx={16} ry={8} fill="#8C5428" />
      {/* Ears */}
      <Circle cx={46} cy={82} r={22} fill="url(#kikiFur)" />
      <Circle cx={46} cy={82} r={12} fill="#F5CFA6" />
      <Circle cx={154} cy={82} r={22} fill="url(#kikiFur)" />
      <Circle cx={154} cy={82} r={12} fill="#F5CFA6" />
      {/* Head */}
      <Circle cx={100} cy={80} r={52} fill="url(#kikiFur)" />
      <Path d="M 58 92 Q 60 56 100 64 Q 140 56 142 92 Q 140 128 100 128 Q 60 128 58 92 Z" fill="url(#kikiFace)" />
      <Ellipse cx={80} cy={46} rx={16} ry={8} fill="#FFFFFF" opacity={0.25} />
      <Face x={100} y={84} gap={32} eye={11} mood={mood} mouthY={22} />
    </G>
  )
}

/** Ada the owl: purple feathers, ear tufts, big round eyes and a little beak. */
function Ada({ mood }: { mood: Mood }) {
  return (
    <G>
      <Defs>
        <Shade id="adaBody" light="#C3A6FF" dark="#6A3FD1" />
        <Shade id="adaBelly" light="#FFF4D6" dark="#F2D9A0" />
      </Defs>
      <Shadow />
      {/* Ear tufts */}
      <Path d="M 52 56 L 46 18 L 82 44 Z" fill="#7D52E0" />
      <Path d="M 148 56 L 154 18 L 118 44 Z" fill="#7D52E0" />
      {/* Body */}
      <Ellipse cx={100} cy={112} rx={64} ry={72} fill="url(#adaBody)" />
      {/* Wings */}
      <Ellipse cx={40} cy={124} rx={16} ry={36} fill="#6A3FD1" />
      <Ellipse cx={160} cy={124} rx={16} ry={36} fill="#6A3FD1" />
      {/* Belly with feather marks */}
      <Ellipse cx={100} cy={140} rx={38} ry={40} fill="url(#adaBelly)" />
      {[
        [88, 132],
        [112, 132],
        [100, 148],
        [86, 162],
        [114, 162],
      ].map(([x, y], i) => (
        <Path key={i} d={`M ${x - 7} ${y} Q ${x} ${y + 7} ${x + 7} ${y}`} stroke="#D9B970" strokeWidth={3} strokeLinecap="round" fill="none" />
      ))}
      {/* Feet */}
      <Ellipse cx={82} cy={184} rx={12} ry={6} fill="#FF9F1C" />
      <Ellipse cx={118} cy={184} rx={12} ry={6} fill="#FF9F1C" />
      {/* Eye discs */}
      <Circle cx={76} cy={82} r={24} fill="#EDE4FF" />
      <Circle cx={124} cy={82} r={24} fill="#EDE4FF" />
      <Ellipse cx={74} cy={50} rx={16} ry={8} fill="#FFFFFF" opacity={0.3} />
      <Face x={100} y={82} gap={48} eye={15} mood={mood} mouth={false} />
      {/* Beak (opens when cheering) */}
      {mood === 'cheer' ? (
        <G>
          <Path d="M 90 102 L 110 102 L 100 112 Z" fill="#FF9F1C" />
          <Path d="M 92 114 L 108 114 L 100 122 Z" fill="#E07B00" />
        </G>
      ) : (
        <Path d="M 90 102 L 110 102 L 100 118 Z" fill="#FF9F1C" />
      )}
    </G>
  )
}
