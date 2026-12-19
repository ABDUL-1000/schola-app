import { useEffect, useMemo, useRef, useState } from 'react'
import { AccessibilityInfo, Animated, Easing, Image, PanResponder, Pressable, View, useWindowDimensions } from 'react-native'
import Svg, { Polyline } from 'react-native-svg'
import { Ionicons } from '@expo/vector-icons'
import { KidText, Raised } from '../ui'
import { kidColors, kidFonts, kidRadius, kidShadow } from '../theme'
import type { Tone } from '../theme'
import { buildTiles, isPictureLink, judgeSpeech, sayHeard, shuffle, wordsOf } from '../engine'
import type { Step } from '../engine'
import { buzz, speak } from '../voice'
import { canListen, listen } from '../listen'

import { tr } from '@/core/i18n'
/**
 * One screen per step type. The player (player.tsx) decides what happens after a right or
 * wrong answer; a step only reports it:
 *  - onRight / onWrong for answered steps (choose, match, build, quiz);
 *  - onDone for practice steps that need finishing before "Next" (trace, speak).
 * `stage` comes from the player: 'hint' and 'shown' make the step point at the answer.
 */

export type Stage = 'ask' | 'hint' | 'shown' | 'right'
type Of<T extends Step['type']> = Extract<Step, { type: T }>
interface Props<T extends Step['type']> {
  step: Of<T>
  stage: Stage
  audio: Record<string, string>
  tone: Tone
  /** Right answer; `line` replaces the usual praise. */
  onRight: (line?: string) => void
  /** Wrong answer; `line` replaces the usual "try again". */
  onWrong: (line?: string) => void
  onDone: () => void
  /** The server can score speech (Azure). */
  scoring: boolean
  learnerId: string
}

const hear = (text: string | undefined, audio: Record<string, string>) => void speak(text, audio)

/** An emoji / letter / word drawn big, or a picture from a link. */
export function Picture({ value, size }: { value?: string; size: number }) {
  if (!value) return null
  if (isPictureLink(value)) return <Image source={{ uri: value }} style={{ width: size, height: size, borderRadius: kidRadius.md }} resizeMode="contain" accessibilityIgnoresInvertColors />
  const big = [...value].length <= 3
  return (
    <KidText weight="bold" center style={{ fontSize: big ? size * 0.62 : size * 0.3, lineHeight: big ? size * 0.8 : size * 0.4 }}>
      {value}
    </KidText>
  )
}

/** Round "hear it again" button. */
export function HearButton({ text, audio, size = 56 }: { text?: string; audio: Record<string, string>; size?: number }) {
  if (!text) return null
  return (
    <Raised color="ocean" radius={size} onPress={() => hear(text, audio)} label={tr('Hear it again')} faceStyle={{ width: size, height: size }}>
      <Ionicons name="volume-high" size={size * 0.5} color={kidColors.white} />
    </Raised>
  )
}

function Prompt({ text, audio }: { text: string; audio: Record<string, string> }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, justifyContent: 'center', paddingHorizontal: 8 }}>
      <HearButton text={text} audio={audio} size={48} />
      <View style={{ flexShrink: 1 }}>
        <KidText size="subtitle" weight="bold">
          {text}
        </KidText>
      </View>
    </View>
  )
}

/** Shakes when `trigger` changes (a wrong answer), pulses while `pulse` is on (the answer being shown). */
function useWiggle(trigger: number, pulse: boolean) {
  const [shake] = useState(() => new Animated.Value(0))
  const [glow] = useState(() => new Animated.Value(0))
  useEffect(() => {
    if (!trigger) return
    shake.setValue(0)
    Animated.timing(shake, { toValue: 1, duration: 420, easing: Easing.linear, useNativeDriver: true }).start()
  }, [trigger, shake])
  useEffect(() => {
    if (!pulse) return
    let loop: Animated.CompositeAnimation | null = null
    void AccessibilityInfo.isReduceMotionEnabled().then((reduce) => {
      if (reduce) return glow.setValue(1)
      loop = Animated.loop(
        Animated.sequence([
          Animated.timing(glow, { toValue: 1, duration: 450, useNativeDriver: true }),
          Animated.timing(glow, { toValue: 0, duration: 450, useNativeDriver: true }),
        ]),
      )
      loop.start()
    })
    return () => {
      loop?.stop()
      glow.setValue(0)
    }
  }, [pulse, glow])
  return {
    transform: [
      { translateX: shake.interpolate({ inputRange: [0, 0.2, 0.4, 0.6, 0.8, 1], outputRange: [0, -10, 10, -7, 7, 0] }) },
      { scale: glow.interpolate({ inputRange: [0, 1], outputRange: [1, 1.08] }) },
    ],
  }
}

/** A tile that can be tapped as an answer. */
function AnswerTile({ children, onPress, color, faded, pulse, shakeKey, width, height, label }: { children: React.ReactNode; onPress?: () => void; color: Tone; faded?: boolean; pulse?: boolean; shakeKey?: number; width: number; height: number; label: string }) {
  const style = useWiggle(shakeKey ?? 0, !!pulse)
  return (
    <Animated.View style={[{ opacity: faded ? 0.35 : 1 }, style]}>
      <Raised color={color} onPress={faded ? undefined : onPress} label={label} faceStyle={{ width, height, padding: 8, backgroundColor: color === 'locked' ? kidColors.white : undefined }}>
        {children}
      </Raised>
    </Animated.View>
  )
}

function useBox() {
  const { width, height } = useWindowDimensions()
  return { width: Math.min(width - 32, 760), short: height < 560 }
}

// ── say: the guide says something, with a big picture ────
function SayStep({ step, audio }: Props<'say'>) {
  const { short } = useBox()
  const size = short ? 150 : 220
  return (
    <View style={{ alignItems: 'center', gap: 18 }}>
      {step.image || step.show ? (
        <Pressable onPress={() => hear(step.text, audio)} accessibilityRole="button" accessibilityLabel={tr('Hear it again')} style={[{ backgroundColor: kidColors.white, borderRadius: kidRadius.xl, padding: 18, minWidth: size, alignItems: 'center', gap: 8 }, kidShadow]}>
          <Picture value={step.image} size={size} />
          {step.show ? <Picture value={step.show} size={step.image ? size * 0.5 : size} /> : null}
        </Pressable>
      ) : null}
      <Prompt text={step.text} audio={audio} />
    </View>
  )
}

// ── choose: tap the right picture / letter ───────────────
function ChooseStep({ step, stage, audio, tone, onRight, onWrong }: Props<'choose'>) {
  const { width, short } = useBox()
  const [wrong, setWrong] = useState<number[]>([])
  const [shake, setShake] = useState<Record<number, number>>({})
  // On a hint, one wrong choice fades away.
  const [hintOff] = useState(() => {
    const others = step.choices.map((_, i) => i).filter((i) => i !== step.answer)
    return others[Math.floor(Math.random() * others.length)]
  })
  const cols = step.choices.length <= 3 ? step.choices.length : 2
  const tile = Math.min((width - 24 * (cols + 1)) / cols, short ? 130 : 180)
  const done = stage === 'right'

  const tap = (i: number) => {
    if (done) return
    const c = step.choices[i]
    if (i === step.answer) {
      if (c.sound) hear(c.sound, audio)
      onRight()
    } else {
      setWrong((w) => [...w, i])
      setShake((s) => ({ ...s, [i]: (s[i] ?? 0) + 1 }))
      onWrong()
    }
  }

  return (
    <View style={{ alignItems: 'center', gap: 18 }}>
      <Prompt text={step.prompt} audio={audio} />
      {step.image || step.show ? (
        <View style={[{ backgroundColor: kidColors.white, borderRadius: kidRadius.lg, padding: 12 }, kidShadow]}>
          <Picture value={step.image ?? step.show} size={short ? 90 : 130} />
        </View>
      ) : null}
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 20, justifyContent: 'center', maxWidth: cols * (tile + 24) }}>
        {step.choices.map((c, i) => {
          const isAnswer = i === step.answer
          const faded = (wrong.includes(i) || ((stage === 'hint' || stage === 'shown') && i === hintOff) || (stage === 'shown' && !isAnswer)) && !(done && isAnswer)
          return (
            <AnswerTile
              key={i}
              color={done && isAnswer ? 'leaf' : stage === 'shown' && isAnswer ? 'sun' : 'locked'}
              faded={faded || (done && !isAnswer)}
              pulse={stage === 'shown' && isAnswer}
              shakeKey={shake[i]}
              onPress={() => tap(i)}
              width={tile}
              height={tile}
              label={c.label || c.sound || tr('Choice {{value}}', { value: i + 1 })}
            >
              {c.image ? <Picture value={c.image} size={tile * 0.7} /> : null}
              {c.label ? (
                <KidText weight="bold" center color={done && isAnswer ? kidColors.white : kidColors.ink} style={{ fontSize: c.image ? 20 : [...c.label].length <= 3 ? tile * 0.42 : 24 }}>
                  {c.label}
                </KidText>
              ) : null}
            </AnswerTile>
          )
        })}
      </View>
    </View>
  )
}

// ── quiz: a question with written options (older children) ──
function QuizStep({ step, stage, audio, onRight, onWrong }: Props<'quiz'>) {
  const { width } = useBox()
  const [wrong, setWrong] = useState<number[]>([])
  const [shake, setShake] = useState<Record<number, number>>({})
  const [hintOff] = useState(() => {
    const others = step.options.map((_, i) => i).filter((i) => i !== step.answer)
    return others[Math.floor(Math.random() * others.length)]
  })
  const done = stage === 'right'
  const tap = (i: number) => {
    if (done) return
    if (i === step.answer) onRight()
    else {
      setWrong((w) => [...w, i])
      setShake((s) => ({ ...s, [i]: (s[i] ?? 0) + 1 }))
      onWrong()
    }
  }
  return (
    <View style={{ gap: 14, width: Math.min(width, 620), alignSelf: 'center' }}>
      <Prompt text={step.question} audio={audio} />
      {step.options.map((o, i) => {
        const isAnswer = i === step.answer
        const faded = (wrong.includes(i) || ((stage === 'hint' || stage === 'shown') && i === hintOff) || (stage === 'shown' && !isAnswer) || (done && !isAnswer)) && !(done && isAnswer)
        return (
          <AnswerTile key={i} color={done && isAnswer ? 'leaf' : stage === 'shown' && isAnswer ? 'sun' : 'locked'} faded={faded} pulse={stage === 'shown' && isAnswer} shakeKey={shake[i]} onPress={() => tap(i)} width={Math.min(width, 620)} height={64} label={o}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, width: '100%', paddingHorizontal: 8 }}>
              <KidText weight="bold" color={done && isAnswer ? kidColors.white : kidColors.inkSoft}>
                {String.fromCharCode(65 + i)}
              </KidText>
              <View style={{ flex: 1 }}>
                <KidText weight="semibold" color={done && isAnswer ? kidColors.white : kidColors.ink}>
                  {o}
                </KidText>
              </View>
            </View>
          </AnswerTile>
        )
      })}
      {(done || stage === 'shown') && step.explain ? (
        <View style={[{ backgroundColor: kidColors.white, borderRadius: kidRadius.md, padding: 16, flexDirection: 'row', gap: 10 }, kidShadow]}>
          <Ionicons name="bulb" size={24} color={kidColors.sunDepth} />
          <View style={{ flex: 1 }}>
            <KidText size="small" weight="medium">
              {step.explain}
            </KidText>
          </View>
        </View>
      ) : null}
    </View>
  )
}

// ── match: tap one on the left, then its partner on the right ──
function MatchStep({ step, stage, audio, tone, onRight, onWrong }: Props<'match'>) {
  const { width, short } = useBox()
  const [right] = useState(() => shuffle(step.pairs.map((_, i) => i)))
  const [picked, setPicked] = useState<number | null>(null)
  const [matched, setMatched] = useState<number[]>([])
  const [shake, setShake] = useState<Record<string, number>>({})
  const next = step.pairs.findIndex((_, i) => !matched.includes(i))
  const help = stage === 'hint' || stage === 'shown'
  const tileW = Math.min((width - 80) / 2, 240)
  const tileH = short ? 60 : Math.min(84, 360 / step.pairs.length + 20)

  const tapLeft = (i: number) => {
    if (matched.includes(i)) return
    buzz.tap()
    setPicked(i)
  }
  const tapRight = (i: number) => {
    if (matched.includes(i) || picked === null) return
    if (picked === i) {
      const now = [...matched, i]
      setMatched(now)
      setPicked(null)
      buzz.right()
      if (now.length === step.pairs.length) onRight()
    } else {
      setShake((s) => ({ ...s, [`r${i}`]: (s[`r${i}`] ?? 0) + 1 }))
      setPicked(null)
      onWrong()
    }
  }
  const face = (v: string, on: boolean) => (isPictureLink(v) ? <Picture value={v} size={tileH - 16} /> : <KidText weight="bold" center color={on ? kidColors.white : kidColors.ink} style={{ fontSize: [...v].length <= 3 ? 30 : 20 }}>{v}</KidText>)

  return (
    <View style={{ alignItems: 'center', gap: 18 }}>
      <Prompt text={step.prompt} audio={audio} />
      <View style={{ flexDirection: 'row', gap: 40 }}>
        <View style={{ gap: 14 }}>
          {step.pairs.map((p, i) => {
            const on = matched.includes(i)
            return (
              <AnswerTile key={i} color={on ? 'leaf' : picked === i ? 'sun' : 'locked'} pulse={help && next === i && picked !== i} onPress={() => tapLeft(i)} width={tileW} height={tileH} label={p.left}>
                {face(p.left, on || picked === i)}
              </AnswerTile>
            )
          })}
        </View>
        <View style={{ gap: 14 }}>
          {right.map((i) => {
            const on = matched.includes(i)
            return (
              <AnswerTile key={i} color={on ? 'leaf' : 'locked'} pulse={stage === 'shown' && picked === next && i === next} shakeKey={shake[`r${i}`]} onPress={() => tapRight(i)} width={tileW} height={tileH} label={step.pairs[i].right}>
                {face(step.pairs[i].right, on)}
              </AnswerTile>
            )
          })}
        </View>
      </View>
    </View>
  )
}

// ── build: put the letters in order to make the word ─────
function BuildStep({ step, stage, audio, tone, onRight, onWrong }: Props<'build'>) {
  const { width } = useBox()
  const [tiles] = useState(() => buildTiles(step.word.toLowerCase(), step.extra?.toLowerCase()))
  const [used, setUsed] = useState<string[]>([])
  const [shake, setShake] = useState<Record<string, number>>({})
  const word = step.word.toLowerCase()
  const pos = used.length
  const done = pos >= word.length
  const nextTile = tiles.find((t) => !used.includes(t.id) && t.ch === word[pos])
  const slot = Math.min(76, (width - 40) / Math.max(word.length, 1) - 10)
  const tileSize = Math.min(72, (width - 40) / Math.max(tiles.length, 1) - 12)

  const tap = (t: { id: string; ch: string }) => {
    if (done || used.includes(t.id)) return
    if (t.ch === word[pos]) {
      const now = [...used, t.id]
      setUsed(now)
      // No letter names here (phonics teaches sounds); the whole word is said at the end.
      buzz.tap()
      if (now.length === word.length) {
        setTimeout(() => {
          void speak(step.word, audio).then(() => onRight())
        }, 500)
      }
    } else {
      setShake((s) => ({ ...s, [t.id]: (s[t.id] ?? 0) + 1 }))
      onWrong()
    }
  }
  const letters = used.map((id) => tiles.find((t) => t.id === id)?.ch ?? '')

  return (
    <View style={{ alignItems: 'center', gap: 22 }}>
      <Prompt text={step.prompt} audio={audio} />
      <View style={{ flexDirection: 'row', gap: 10 }}>
        {[...word].map((_, i) => (
          <View key={i} style={{ width: slot, height: slot + 8, borderRadius: 16, backgroundColor: letters[i] ? kidColors[done ? 'leaf' : tone] : kidColors.white, borderWidth: 3, borderColor: letters[i] ? 'transparent' : kidColors.lockedDepth, borderStyle: letters[i] ? 'solid' : 'dashed', alignItems: 'center', justifyContent: 'center' }}>
            <KidText weight="bold" color={kidColors.white} style={{ fontSize: slot * 0.55 }}>
              {letters[i] ?? ''}
            </KidText>
          </View>
        ))}
      </View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12, justifyContent: 'center' }}>
        {tiles.map((t) => (
          <AnswerTile key={t.id} color="sun" faded={used.includes(t.id)} pulse={(stage === 'hint' || stage === 'shown') && nextTile?.id === t.id} shakeKey={shake[t.id]} onPress={() => tap(t)} width={tileSize} height={tileSize} label={tr('Letter {{ch}}', { ch: t.ch })}>
            <KidText weight="bold" color={kidColors.white} style={{ fontSize: tileSize * 0.55 }}>
              {t.ch}
            </KidText>
          </AnswerTile>
        ))}
      </View>
    </View>
  )
}

// ── trace: draw over a big letter with a finger ──────────
function TraceStep({ step, audio, tone, onDone }: Props<'trace'>) {
  const { width, short } = useBox()
  const size = Math.min(width - 16, short ? 240 : 340)
  // Lowercase letters are short: draw them bigger so there is plenty to trace.
  const small = step.letter === step.letter.toLowerCase() && step.letter !== step.letter.toUpperCase()
  const [lines, setLines] = useState<{ x: number; y: number }[][]>([])
  const [drawn, setDrawn] = useState(0)
  // Lenient on purpose: enough drawing over the box counts. It's practice, not a test.
  const enough = drawn >= size * 1.3

  useEffect(() => {
    if (enough) onDone()
  }, [enough, onDone])

  // Where the finger was last (kept outside React state: it changes on every move).
  const [pen] = useState<{ last: { x: number; y: number } | null }>(() => ({ last: null }))
  const [responder] = useState(() =>
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderGrant: (e) => {
        const { locationX: x, locationY: y } = e.nativeEvent
        pen.last = { x, y }
        setLines((l) => [...l, [{ x, y }]])
      },
      onPanResponderMove: (e) => {
        const { locationX: x, locationY: y } = e.nativeEvent
        const last = pen.last
        const d = last ? Math.hypot(x - last.x, y - last.y) : 0
        if (last && d < 3) return
        pen.last = { x, y }
        setDrawn((n) => n + d)
        setLines((l) => (l.length ? [...l.slice(0, -1), [...l[l.length - 1], { x, y }]] : [[{ x, y }]]))
      },
      onPanResponderTerminationRequest: () => false,
    }),
  )

  return (
    <View style={{ alignItems: 'center', gap: 16 }}>
      <Prompt text={step.prompt} audio={audio} />
      <View style={[{ width: size, height: size, backgroundColor: kidColors.white, borderRadius: kidRadius.xl, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }, kidShadow]}>
        <KidText weight="bold" color={kidColors.locked} style={{ fontSize: size * (small ? 1.1 : [...step.letter].length > 1 ? 0.58 : 0.78), lineHeight: size * (small ? 1.1 : 0.95), fontFamily: kidFonts.bold }}>
          {step.letter}
        </KidText>
        <View {...responder.panHandlers} style={{ position: 'absolute', top: 0, left: 0, width: size, height: size }}>
          <Svg width={size} height={size}>
            {lines.map((l, i) => (
              <Polyline key={i} points={l.map((p) => `${p.x},${p.y}`).join(' ')} stroke={kidColors[tone]} strokeWidth={18} strokeLinecap="round" strokeLinejoin="round" fill="none" />
            ))}
          </Svg>
        </View>
      </View>
      <Raised color="locked" onPress={() => { setLines([]); setDrawn(0) }} label={tr('Clear')} faceStyle={{ paddingHorizontal: 22, height: 48, flexDirection: 'row', gap: 8, backgroundColor: kidColors.white }}>
        <Ionicons name="refresh" size={22} color={kidColors.ink} />
        <KidText weight="bold">{tr('Again')}</KidText>
      </Raised>
    </View>
  )
}

// ── speak: hear a word, then say it out loud; the app listens ──
function SpeakStep({ step, stage, audio, tone, onRight, onWrong, onDone, scoring, learnerId }: Props<'speak'>) {
  const { short } = useBox()
  // checking → ready ⇄ listening → (reaction); "tap" = listening can't work here: "I said it!" button.
  const [mode, setMode] = useState<'checking' | 'ready' | 'listening' | 'tap'>('checking')
  const [level, setLevel] = useState(0)
  const [said, setSaid] = useState(false)
  const session = useRef<ReturnType<typeof listen> | null>(null)
  const done = stage === 'right'

  useEffect(() => {
    let live = true
    void canListen().then((r) => live && setMode(r === 'yes' ? 'ready' : 'tap'))
    return () => {
      live = false
      session.current?.cancel()
    }
  }, [])

  const go = async () => {
    if (done) return
    if (mode === 'listening') return session.current?.stop()
    if (mode !== 'ready') return
    setMode('listening')
    const s = listen({ expect: step.expect, scoring, learnerId, onLevel: setLevel })
    session.current = s
    const heard = await s.done
    session.current = null
    setLevel(0)
    if (heard.by === 'none') return setMode('tap')
    setMode('ready')
    const v = judgeSpeech(step.expect, heard)
    if (v === 'great') onRight(sayHeard.great())
    else onWrong(sayHeard[v]())
  }

  // After 3 tries (or when listening can't work) the child says it with the guide and taps.
  const tapMode = mode === 'tap' || stage === 'shown'
  const listening = mode === 'listening'

  return (
    <View style={{ alignItems: 'center', gap: 20 }}>
      <Prompt text={step.prompt} audio={audio} />
      <Pressable onPress={() => hear(step.expect, audio)} accessibilityRole="button" accessibilityLabel={tr('Hear {{expect}}', { expect: step.expect })} style={[{ backgroundColor: kidColors.white, borderRadius: kidRadius.xl, padding: 20, alignItems: 'center', gap: 10, minWidth: 220 }, kidShadow]}>
        {step.image ? <Picture value={step.image} size={short ? 110 : 160} /> : null}
        <KidText weight="bold" center style={{ fontSize: [...step.expect].length <= 4 ? 64 : 34 }}>
          {step.expect}
        </KidText>
        <Ionicons name="volume-high" size={26} color={kidColors.oceanDepth} />
      </Pressable>

      {tapMode ? (
        <Raised
          color={said || done ? 'leaf' : tone}
          radius={60}
          onPress={() => {
            if (said || done) return
            setSaid(true)
            if (stage === 'shown') onRight('Great talking!')
            else onDone()
          }}
          label={tr('I said it')}
          faceStyle={{ paddingHorizontal: 28, height: 72, flexDirection: 'row', gap: 10 }}
        >
          <Ionicons name={said || done ? 'checkmark' : 'mic'} size={32} color={kidColors.white} />
          <KidText size="subtitle" weight="bold" color={kidColors.white}>
            {said || done ? 'Great talking!' : 'I said it!'}
          </KidText>
        </Raised>
      ) : (
        <View style={{ alignItems: 'center', gap: 10 }}>
          <View style={{ width: 150, height: 150, alignItems: 'center', justifyContent: 'center' }}>
            {/* The ring grows with the child's voice while listening. */}
            {listening ? <View pointerEvents="none" style={{ position: 'absolute', width: 120 + level * 30, height: 120 + level * 30, borderRadius: 90, backgroundColor: kidColors[tone], opacity: 0.25 }} /> : null}
            <Raised color={done ? 'leaf' : listening ? 'coral' : tone} radius={60} onPress={mode === 'checking' || done ? undefined : () => void go()} label={listening ? tr('Listening. Tap when you are done') : tr('Tap and say it')} faceStyle={{ width: 110, height: 104 }}>
              <Ionicons name={done ? 'checkmark' : listening ? 'ear' : 'mic'} size={52} color={kidColors.white} />
            </Raised>
          </View>
          <KidText weight="bold" color={kidColors.inkSoft}>
            {done ? 'You said it!' : mode === 'checking' ? 'Getting ready…' : listening ? "I'm listening…" : 'Tap the mic and say it'}
          </KidText>
        </View>
      )}
    </View>
  )
}

// ── note: a short lesson card (older children) ───────────
function NoteStep({ step, audio }: Props<'note'>) {
  const { width } = useBox()
  return (
    <View style={[{ backgroundColor: kidColors.white, borderRadius: kidRadius.lg, padding: 22, gap: 12, width: Math.min(width, 680), alignSelf: 'center' }, kidShadow]}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <View style={{ flex: 1 }}>{step.title ? <KidText size="subtitle" weight="bold">{step.title}</KidText> : null}</View>
        <HearButton text={[step.title, step.body].filter(Boolean).join('. ')} audio={audio} size={44} />
      </View>
      {step.image ? <Picture value={step.image} size={Math.min(width - 60, 360)} /> : null}
      <KidText weight="regular" style={{ lineHeight: 28 }}>
        {step.body}
      </KidText>
    </View>
  )
}

// ── page: a storybook page, read aloud with the words lighting up ──
function PageStep({ step, audio, tone }: Props<'page'>) {
  const { width, short } = useBox()
  const words = useMemo(() => wordsOf(step.text), [step.text])
  const [lit, setLit] = useState(-1)
  const [reading, setReading] = useState(0)

  // We don't know exactly when each word is said, so light them up at a steady reading pace.
  useEffect(() => {
    let cancelled = false
    const timers: ReturnType<typeof setTimeout>[] = []
    let t = 350
    words.forEach((w, i) => {
      if (!w.trim()) return
      timers.push(setTimeout(() => !cancelled && setLit(i), t))
      t += 240 + w.length * 55
    })
    timers.push(setTimeout(() => !cancelled && setLit(-1), t + 400))
    void speak(step.text, audio)
    return () => {
      cancelled = true
      timers.forEach(clearTimeout)
    }
  }, [words, step.text, audio, reading])

  return (
    <View style={{ alignItems: 'center', gap: 16, width: Math.min(width, 720), alignSelf: 'center' }}>
      {step.image ? (
        <View style={[{ backgroundColor: kidColors.white, borderRadius: kidRadius.xl, padding: 10 }, kidShadow]}>
          <Picture value={step.image} size={short ? 160 : Math.min(width - 40, 380)} />
        </View>
      ) : null}
      <View style={[{ backgroundColor: kidColors.white, borderRadius: kidRadius.lg, padding: 20, flexDirection: 'row', flexWrap: 'wrap' }, kidShadow]}>
        {words.map((w, i) =>
          w.trim() ? (
            <Pressable key={i} onPress={() => hear(w.replace(/[^\p{L}\p{N}'-]/gu, ''), audio)} accessibilityRole="button" accessibilityLabel={w}>
              <KidText size="subtitle" weight="semibold" color={i === lit ? kidColors.white : kidColors.ink} style={{ backgroundColor: i === lit ? kidColors[tone] : 'transparent', borderRadius: 8, paddingHorizontal: 2 }}>
                {w}
              </KidText>
            </Pressable>
          ) : (
            <KidText key={i} size="subtitle">
              {' '}
            </KidText>
          ),
        )}
      </View>
      <Raised color="ocean" onPress={() => setReading((n) => n + 1)} label={tr('Read it again')} faceStyle={{ paddingHorizontal: 22, height: 52, flexDirection: 'row', gap: 8 }}>
        <Ionicons name="volume-high" size={22} color={kidColors.white} />
        <KidText weight="bold" color={kidColors.white}>
          {tr('Read it again')}
        </KidText>
      </Raised>
    </View>
  )
}

export function StepView(props: Props<Step['type']>) {
  switch (props.step.type) {
    case 'say':
      return <SayStep {...(props as Props<'say'>)} />
    case 'choose':
      return <ChooseStep {...(props as Props<'choose'>)} />
    case 'quiz':
      return <QuizStep {...(props as Props<'quiz'>)} />
    case 'match':
      return <MatchStep {...(props as Props<'match'>)} />
    case 'build':
      return <BuildStep {...(props as Props<'build'>)} />
    case 'trace':
      return <TraceStep {...(props as Props<'trace'>)} />
    case 'speak':
      return <SpeakStep {...(props as Props<'speak'>)} />
    case 'note':
      return <NoteStep {...(props as Props<'note'>)} />
    case 'page':
      return <PageStep {...(props as Props<'page'>)} />
  }
}

/** The main thing the guide says when a step opens. (Pages read themselves.) */
export function openingLine(s: Step) {
  switch (s.type) {
    case 'say':
      return s.text
    case 'choose':
    case 'match':
    case 'trace':
    case 'build':
    case 'speak':
      return s.prompt
    case 'quiz':
      return s.question
    default:
      return undefined
  }
}
