import { useEffect, useState } from 'react'
import { AccessibilityInfo, Animated, Easing, View } from 'react-native'
import Svg, { Path } from 'react-native-svg'
import { Ionicons } from '@expo/vector-icons'
import { KidText, Raised, Stars } from './ui'
import { SceneryItem } from './scenery'
import { Mascot } from './mascots'
import { kidColors } from './theme'
import type { World } from './worlds'

/** One stop on the map. */
export interface MapStop {
  id: string
  title: string
  /** done: finished (with stars), current: the next one to play, locked: not yet. */
  state: 'done' | 'current' | 'locked'
  stars?: number
  /** Story / review stops get a special icon. */
  kind?: 'lesson' | 'story' | 'review'
  /** Part of a paid plan the family doesn't have yet. */
  paid?: boolean
}

const STEP = 120 // vertical space per stop
const STOP = 84 // stop size
const TOP = 40

/**
 * The winding path of lessons in a world (like a board game). The current stop
 * bounces and the world's guide stands next to it.
 */
export function WorldMap({ world, stops, width, onStop }: { world: World; stops: MapStop[]; width: number; onStop: (s: MapStop) => void }) {
  const amp = Math.min(width * 0.26, 140)
  const pos = stops.map((_, i) => ({ x: width / 2 + Math.sin(i * 0.95) * amp, y: TOP + i * STEP + STOP / 2 }))
  const height = TOP + stops.length * STEP + 40

  // The road between stops: a smooth curve through every stop.
  const road = pos.reduce((d, p, i) => {
    if (i === 0) return `M ${p.x} ${p.y}`
    const prev = pos[i - 1]
    const midY = (prev.y + p.y) / 2
    return `${d} C ${prev.x} ${midY}, ${p.x} ${midY}, ${p.x} ${p.y}`
  }, '')

  return (
    <View style={{ width, height }}>
      <Svg width={width} height={height} style={{ position: 'absolute' }}>
        <Path d={road} stroke="#000" strokeOpacity={0.12} strokeWidth={34} strokeLinecap="round" fill="none" />
        <Path d={road} stroke="#FFFFFF" strokeOpacity={0.75} strokeWidth={8} strokeDasharray="2 18" strokeLinecap="round" fill="none" />
      </Svg>

      {/* Scenery on the side away from the path */}
      {pos.map((p, i) => {
        const left = p.x > width / 2
        const x = left ? Math.max(4, p.x - amp - 70) : Math.min(width - 74, p.x + amp - 10)
        return i % 2 === 1 ? (
          <View key={`s${i}`} pointerEvents="none" style={{ position: 'absolute', top: p.y - 40, left: x }}>
            <SceneryItem kind={world.scenery} variant={i} size={i % 4 === 1 ? 80 : 64} />
          </View>
        ) : null
      })}

      {stops.map((s, i) => (
        <StopButton key={s.id} stop={s} world={world} x={pos[i].x} y={pos[i].y} index={i} onPress={() => onStop(s)} mascotSide={pos[i].x > width / 2 ? 'left' : 'right'} />
      ))}
    </View>
  )
}

function StopButton({ stop, world, x, y, index, onPress, mascotSide }: { stop: MapStop; world: World; x: number; y: number; index: number; onPress: () => void; mascotSide: 'left' | 'right' }) {
  const [bounce] = useState(() => new Animated.Value(0))
  const current = stop.state === 'current'

  useEffect(() => {
    if (!current) return
    let loop: Animated.CompositeAnimation | null = null
    void AccessibilityInfo.isReduceMotionEnabled().then((reduce) => {
      if (reduce) return
      loop = Animated.loop(
        Animated.sequence([
          Animated.timing(bounce, { toValue: 1, duration: 500, easing: Easing.out(Easing.quad), useNativeDriver: true }),
          Animated.timing(bounce, { toValue: 0, duration: 500, easing: Easing.in(Easing.quad), useNativeDriver: true }),
          Animated.delay(600),
        ]),
      )
      loop.start()
    })
    return () => loop?.stop()
  }, [current, bounce])

  const paid = !!stop.paid && stop.state !== 'done'
  const color = paid ? 'sun' : stop.state === 'locked' ? 'locked' : world.tone
  const icon: keyof typeof Ionicons.glyphMap =
    paid ? 'key' : stop.state === 'locked' ? 'lock-closed' : stop.kind === 'story' ? 'book' : stop.kind === 'review' ? 'trophy' : stop.state === 'done' ? 'checkmark' : 'star'

  return (
    <View style={{ position: 'absolute', left: x - STOP / 2, top: y - STOP / 2, width: STOP, alignItems: 'center' }}>
      {current ? (
        <View pointerEvents="none" style={{ position: 'absolute', top: -34, [mascotSide]: -112, zIndex: 2 }}>
          <Mascot name={world.guide} size={100} />
        </View>
      ) : null}
      <Animated.View style={{ transform: [{ translateY: bounce.interpolate({ inputRange: [0, 1], outputRange: [0, -10] }) }] }}>
        <Raised color={color} onPress={onPress} radius={STOP / 2} label={`${stop.title}${stop.state === 'locked' ? ', locked' : ''}`} faceStyle={{ width: STOP, height: STOP - 6 }}>
          <Ionicons name={icon} size={36} color={stop.state === 'locked' && !paid ? kidColors.lockedDepth : kidColors.white} />
        </Raised>
      </Animated.View>
      {stop.state === 'done' ? (
        <View style={{ marginTop: 4 }}>
          <Stars count={stop.stars ?? 0} />
        </View>
      ) : current ? (
        <View style={{ marginTop: 6, backgroundColor: kidColors.white, borderRadius: 12, paddingHorizontal: 10, paddingVertical: 2 }}>
          <KidText size="small" weight="bold">
            {index === 0 ? 'Start' : 'Next'}
          </KidText>
        </View>
      ) : null}
    </View>
  )
}
