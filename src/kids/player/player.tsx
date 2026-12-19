import { useCallback, useEffect, useRef, useState } from 'react'
import { AccessibilityInfo, Animated, Easing, ScrollView, View, useWindowDimensions } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg'
import { Ionicons } from '@expo/vector-icons'
import { Bubble, KidButton, KidText, Raised } from '../ui'
import { Mascot } from '../mascots'
import type { Mood } from '../mascots'
import { kidColors, kidRadius } from '../theme'
import type { World } from '../worlds'
import { afterWrong, isAnswered, itemAt, newClientId, outcomeFor, say, sayHeard, scoreOf, skillsOf, starsFor } from '../engine'
import type { Outcome, PlayableLesson } from '../engine'
import type { Attempt } from '../api'
import { buzz, speak, stopSpeaking } from '../voice'
import { StepView, openingLine } from './steps'
import type { Stage } from './steps'
import { flipX } from '@/core/rtl'

import { tr } from '@/core/i18n'
/**
 * Plays one lesson, step by step, with the world's guide reacting:
 *  - right → cheer and praise, then on to the next step;
 *  - wrong → "try again", then a hint, then the answer is shown to tap (never stuck);
 *  - no tap for a while → the guide nudges and repeats the question (once per step);
 *  - the end → stars and a celebration, or "let's practise again" under 70%.
 * The result is handed to `onResult` (the screen saves it, online or offline).
 */
export function Player({ lesson, world, learnerId, previousStars, hasNext, onResult, onExit, onNext }: { lesson: PlayableLesson; learnerId: string; world: World; previousStars: number; hasNext: boolean; onResult: (a: Attempt) => void; onExit: () => void; onNext: () => void }) {
  const { width, height } = useWindowDimensions()
  const [round, setRound] = useState(0)
  const [index, setIndex] = useState(0)
  const [outcomes, setOutcomes] = useState<Outcome[]>([])
  const [wrong, setWrong] = useState(0)
  const [stage, setStage] = useState<Stage>('ask')
  const [practised, setPractised] = useState(false)
  const [mood, setMood] = useState<Mood>('happy')
  const [line, setLine] = useState(() => (lesson.steps[0] ? (openingLine(lesson.steps[0]) ?? '') : ''))
  const [touched, setTouched] = useState(0)
  const [nudged, setNudged] = useState(false)
  const [startedAt, setStartedAt] = useState(() => Date.now())
  const [result, setResult] = useState<{ score: number; stars: number } | null>(null)
  // Guards against a step finishing twice (a late voice callback after moving on).
  const guard = useRef({ at: -1, finished: false })
  const step = itemAt(lesson.steps, index)
  const audio = lesson.audio

  // A new step: say its opening line. (Story pages read themselves.)
  useEffect(() => {
    const s = itemAt(lesson.steps, index)
    const first = s ? openingLine(s) : undefined
    if (first && s?.type !== 'page') void speak(first, audio)
  }, [index, round, lesson, audio])

  useEffect(() => () => stopSpeaking(), [])

  /** Move to a step with everything fresh. */
  const show = useCallback(
    (i: number) => {
      const s = itemAt(lesson.steps, i)
      setWrong(0)
      setStage('ask')
      setPractised(false)
      setNudged(false)
      setMood('happy')
      setLine(s ? (openingLine(s) ?? (s.type === 'note' ? (s.title ?? '') : '')) : '')
      setIndex(i)
    },
    [lesson],
  )

  const finish = useCallback(
    (list: Outcome[]) => {
      if (guard.current.finished) return
      guard.current.finished = true
      const outs = lesson.steps.map((s, i) => (isAnswered(s) ? (list[i] ?? 'shown') : 'none'))
      const score = scoreOf(outs)
      const stars = starsFor(score)
      // Speaking doesn't change the stars, but sounds a child finds hard go on the practice list.
      const tried = lesson.steps.map((s, i) => (isAnswered(s) ? outs[i] : s.type === 'speak' ? (list[i] ?? 'none') : 'none'))
      const { missed, correct } = skillsOf(lesson.steps, tried)
      setResult({ score, stars })
      setMood(stars ? 'cheer' : 'think')
      void speak(say.finish(stars))
      onResult({ clientId: newClientId(), lessonId: lesson.id, score, seconds: Math.round((Date.now() - startedAt) / 1000), missed, correct, playedAt: new Date().toISOString() })
    },
    [lesson, onResult, startedAt],
  )

  const advance = useCallback(
    (from: number, list: Outcome[]) => {
      if (guard.current.at === from) return
      guard.current.at = from
      if (from >= lesson.steps.length - 1) finish(list)
      else show(from + 1)
    },
    [lesson, finish, show],
  )

  const onRight = (said?: string) => {
    if (stage === 'right') return
    const shown = stage === 'shown'
    const list = [...outcomes]
    list[index] = outcomeFor(wrong, shown)
    setOutcomes(list)
    setStage('right')
    setMood('cheer')
    buzz.right()
    const words = said ?? (shown ? "That's it! Well done." : say.praise())
    setLine(words)
    // A quiz with an explanation waits for "Next" so it can be read.
    const hold = step?.type === 'quiz' && !!step.explain
    const from = index
    const minWait = new Promise((r) => setTimeout(r, 1100))
    void Promise.all([speak(words), minWait]).then(() => {
      if (!hold) advance(from, list)
    })
  }

  const onWrong = (said?: string) => {
    const n = wrong + 1
    setWrong(n)
    buzz.wrong()
    setMood('oops')
    setTimeout(() => setMood((m) => (m === 'oops' ? 'happy' : m)), 1400)
    const next = afterWrong(n)
    let words: string
    const speaking = step?.type === 'speak'
    if (next === 'again') words = said ?? say.tryAgain()
    else if (next === 'hint') {
      setStage((s) => (s === 'shown' ? s : 'hint'))
      words = step?.type === 'choose' && step.hint ? step.hint : speaking ? (said ?? say.hint()) : say.hint()
    } else {
      setStage('shown')
      words = speaking ? sayHeard.together() : say.shown()
    }
    setLine(words)
    // Speaking: say the word again so the child can copy it.
    void speak(words, audio).then(() => (step?.type === 'speak' ? speak(step.expect, audio) : undefined))
  }

  const onDone = useCallback(() => {
    setPractised(true)
    setMood('cheer')
    const words = say.praise()
    setLine(words)
    buzz.right()
    void speak(words)
  }, [])

  /** The "Next" arrow on steps that are watched, read or practised. */
  const nextStep = () => {
    if (!step) return
    const list = [...outcomes]
    list[index] = isAnswered(step) ? (list[index] ?? 'first') : 'none'
    setOutcomes(list)
    stopSpeaking()
    advance(index, list)
  }

  // The nudge: nothing tapped for 9 seconds on a question.
  useEffect(() => {
    if (!step || !isAnswered(step) || stage === 'right' || stage === 'shown' || nudged || result) return
    const t = setTimeout(() => {
      setNudged(true)
      setMood('think')
      const words = say.idle()
      setLine(words)
      void speak(words).then(() => speak(openingLine(step), audio))
    }, 9000)
    return () => clearTimeout(t)
  }, [step, stage, nudged, touched, result, audio])

  const again = () => {
    stopSpeaking()
    guard.current = { at: -1, finished: false }
    setResult(null)
    setOutcomes([])
    setStartedAt(Date.now())
    setRound((r) => r + 1)
    show(0)
  }

  const needsNext = step && (!isAnswered(step) ? (step.type === 'trace' || step.type === 'speak' ? practised : true) : stage === 'right' && step.type === 'quiz' && !!step.explain)
  const progress = (index + (stage === 'right' || (needsNext && !isAnswered(step)) ? 1 : 0)) / lesson.steps.length
  const wide = width >= 720
  const guide = (world.guide ?? 'tobi') as 'tobi' | 'kiki' | 'ada'

  return (
    <View style={{ flex: 1, backgroundColor: kidColors.paper }} onTouchStart={() => setTouched((n) => n + 1)}>
      <Svg width={width} height={height} style={{ position: 'absolute' }}>
        <Defs>
          <LinearGradient id="play" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={world.sky[1]} />
            <Stop offset="1" stopColor={kidColors.paper} />
          </LinearGradient>
        </Defs>
        <Rect width={width} height={height} fill="url(#play)" />
      </Svg>
      <SafeAreaView style={{ flex: 1 }}>
        {/* Close and progress */}
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: 16, paddingTop: 8 }}>
          <Raised color="locked" radius={kidRadius.pill} onPress={onExit} label={tr('Close lesson')} faceStyle={{ width: 52, height: 52, backgroundColor: kidColors.white }}>
            <Ionicons name="close" size={30} color={kidColors.ink} />
          </Raised>
          <View style={{ flex: 1, height: 22, borderRadius: 11, backgroundColor: kidColors.white, overflow: 'hidden' }}>
            <View style={{ width: `${Math.max(4, progress * 100)}%`, height: '100%', borderRadius: 11, backgroundColor: kidColors[world.tone] }} />
          </View>
        </View>

        <ScrollView contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', padding: 16, paddingBottom: 24 }}>
          {step ? <StepView key={`${round}-${index}`} step={step} stage={stage} audio={audio} tone={world.tone} onRight={onRight} onWrong={onWrong} onDone={onDone} scoring={!!lesson.scoring} learnerId={learnerId} /> : null}
        </ScrollView>

        {/* The guide reacts at the bottom; "Next" on the right when the step is read/watched. */}
        <View style={{ flexDirection: 'row', alignItems: 'flex-end', paddingHorizontal: 12, paddingBottom: 12, gap: 8 }}>
          <Mascot name={guide} mood={mood} size={wide ? 120 : 92} />
          <View style={{ flex: 1, paddingBottom: 18 }}>{line ? <Bubble text={line} side="left" /> : null}</View>
          {needsNext ? (
            <Raised color="leaf" radius={kidRadius.pill} onPress={nextStep} label={tr('Next')} style={{ marginBottom: 14 }} faceStyle={{ width: 80, height: 80 }}>
              <Ionicons name="arrow-forward" size={40} color={kidColors.white} style={flipX} />
            </Raised>
          ) : null}
        </View>
      </SafeAreaView>

      {result ? <Celebration world={world} guide={guide} stars={result.stars} coins={Math.max(0, result.stars - previousStars) * 10} hasNext={hasNext && result.stars > 0} onAgain={again} onNext={onNext} onMap={onExit} /> : null}
    </View>
  )
}

/** End of a lesson: stars pop in one by one, confetti for a pass, and what to do next. */
function Celebration({ world, guide, stars, coins, hasNext, onAgain, onNext, onMap }: { world: World; guide: 'tobi' | 'kiki' | 'ada'; stars: number; coins: number; hasNext: boolean; onAgain: () => void; onNext: () => void; onMap: () => void }) {
  const { width, height } = useWindowDimensions()
  const [pop] = useState(() => [0, 1, 2].map(() => new Animated.Value(0)))
  const [fall] = useState(() => new Animated.Value(0))
  const [still, setStill] = useState(false)
  const [bits] = useState(() =>
    Array.from({ length: 28 }, (_, i) => ({
      x: Math.random(),
      drift: (Math.random() - 0.5) * 120,
      spin: (Math.random() - 0.5) * 900,
      delay: Math.random() * 0.35,
      size: 10 + Math.random() * 10,
      color: [kidColors.sun, kidColors.coral, kidColors.leaf, kidColors.ocean, kidColors.grape, kidColors.berry][i % 6],
    })),
  )

  useEffect(() => {
    void AccessibilityInfo.isReduceMotionEnabled().then((reduce) => {
      setStill(reduce)
      if (reduce) return pop.forEach((p, i) => i < stars && p.setValue(1))
      Animated.stagger(
        350,
        pop.slice(0, stars).map((p) => Animated.spring(p, { toValue: 1, friction: 4, tension: 120, useNativeDriver: true })),
      ).start()
      if (stars) Animated.timing(fall, { toValue: 1, duration: 2600, easing: Easing.out(Easing.quad), useNativeDriver: true }).start()
    })
  }, [pop, fall, stars])

  const passed = stars > 0
  return (
    <View style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(43,35,80,0.55)', alignItems: 'center', justifyContent: 'center', padding: 20 }}>
      {passed && !still
        ? bits.map((b, i) => (
            <Animated.View
              key={i}
              pointerEvents="none"
              style={{
                position: 'absolute',
                top: -30,
                left: b.x * width,
                width: b.size,
                height: b.size * 0.6,
                borderRadius: 3,
                backgroundColor: b.color,
                transform: [
                  { translateY: fall.interpolate({ inputRange: [0, b.delay, 1], outputRange: [0, 0, height + 60] }) },
                  { translateX: fall.interpolate({ inputRange: [0, 1], outputRange: [0, b.drift] }) },
                  { rotate: fall.interpolate({ inputRange: [0, 1], outputRange: ['0deg', `${b.spin}deg`] }) },
                ],
              }}
            />
          ))
        : null}
      <View style={{ backgroundColor: kidColors.white, borderRadius: kidRadius.xl, padding: 24, alignItems: 'center', gap: 14, width: Math.min(width - 40, 440) }}>
        <View style={{ marginTop: -90 }}>
          <Mascot name={guide} mood={passed ? 'cheer' : 'think'} size={150} />
        </View>
        <KidText size="title" weight="bold" center>
          {say.finish(stars)}
        </KidText>
        <View style={{ flexDirection: 'row', gap: 10 }}>
          {pop.map((p, i) => (
            <View key={i} style={{ width: 70, height: 70, alignItems: 'center', justifyContent: 'center' }}>
              <Ionicons name="star" size={64} color={kidColors.locked} style={{ position: 'absolute' }} />
              <Animated.View style={{ transform: [{ scale: p }] }}>
                <Ionicons name="star" size={64} color={kidColors.star} />
              </Animated.View>
            </View>
          ))}
        </View>
        {coins > 0 ? (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: '#FFF4CC', borderRadius: kidRadius.pill, paddingHorizontal: 16, paddingVertical: 6 }}>
            <Ionicons name="ellipse" size={20} color={kidColors.sunDepth} />
            <KidText weight="bold">{tr('+{{coins}} coins', { coins: coins })}</KidText>
          </View>
        ) : null}
        <View style={{ gap: 12, width: '100%' }}>
          {hasNext ? <KidButton title={tr('Next lesson')} icon="arrow-forward" color={world.tone} onPress={onNext} /> : null}
          {stars < 3 ? <KidButton title={passed ? tr('Play again') : tr('Let\'s try again')} icon="refresh" color={passed ? 'sun' : world.tone} onPress={onAgain} /> : null}
          <KidButton title={tr('Back to the map')} icon="map" color="ocean" onPress={onMap} />
        </View>
      </View>
    </View>
  )
}

