import { useEffect, useRef, useState } from 'react'
import { AccessibilityInfo, Animated, Easing, StyleSheet, View } from 'react-native'
import * as SplashScreen from 'expo-splash-screen'
import { BRAND } from '@/core/brand'
import { fonts } from '@/core/theme'

import { tr } from '@/core/i18n'
/**
 * Animated splash. It starts on exactly the frame the phone's own splash shows (same navy, same
 * mark, same size), then the cover swings open on its spine, the pages lift, "schola" rises in,
 * and it fades into the app. It waits for `ready` (sign-in check done) before fading out.
 */
export function BrandSplash({ ready }: { ready: boolean }) {
  const [done, setDone] = useState(false)
  const [cover] = useState(() => new Animated.Value(0)) // 0 closed → 1 swung open
  const [pages] = useState(() => new Animated.Value(0)) // 0 resting → 1 lifted
  const [word] = useState(() => new Animated.Value(0)) // "schola" text in
  const [tag] = useState(() => new Animated.Value(0)) // the label under it
  const [leave] = useState(() => new Animated.Value(0)) // 1 = faded out
  const intro = useRef<Promise<void> | null>(null)
  const [reduceMotion, setReduceMotion] = useState(false)

  // The native splash's mark: splash.png is a square `imageWidth` wide with the mark at 90% of it.
  const markH = BRAND.splashImageWidth * 0.9
  const markW = markH * BRAND.ratio.mark
  const spine = markW * (494 / 774 - 0.5) // the gap between cover and pages, from the centre

  const onLayout = () => {
    // Our first frame is on screen and matches the native splash: swap them.
    void SplashScreen.hideAsync()
    if (intro.current) return
    intro.current = AccessibilityInfo.isReduceMotionEnabled().then(
      (reduce) =>
        new Promise<void>((resolve) => {
          setReduceMotion(reduce)
          if (reduce) {
            word.setValue(1)
            tag.setValue(1)
            resolve()
            return
          }
          Animated.sequence([
            // Slower, calmer intro (about 3.5 s in all) so people can take the brand in.
            Animated.delay(400),
            Animated.parallel([
              Animated.timing(cover, { toValue: 1, duration: 850, easing: Easing.inOut(Easing.cubic), useNativeDriver: true }),
              Animated.timing(pages, { toValue: 1, duration: 850, easing: Easing.out(Easing.back(1.6)), useNativeDriver: true }),
            ]),
            Animated.delay(250),
            Animated.parallel([
              Animated.spring(cover, { toValue: 0, friction: 7, tension: 28, useNativeDriver: true }),
              Animated.spring(pages, { toValue: 0, friction: 7, tension: 26, useNativeDriver: true }),
              Animated.timing(word, { toValue: 1, duration: 800, delay: 250, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
            ]),
            Animated.timing(tag, { toValue: 1, duration: 500, easing: Easing.out(Easing.quad), useNativeDriver: true }),
          ]).start(() => resolve())
        }),
    )
  }

  // Fade out once the intro has played and the app is ready underneath.
  useEffect(() => {
    if (!ready) return
    let cancelled = false
    const wait = intro.current ?? Promise.resolve()
    void wait.then(() => {
      if (cancelled) return
      Animated.timing(leave, { toValue: 1, duration: reduceMotion ? 200 : 600, delay: reduceMotion ? 0 : 700, easing: Easing.in(Easing.quad), useNativeDriver: true }).start(() => setDone(true))
    })
    return () => {
      cancelled = true
    }
  }, [ready, leave, reduceMotion])

  if (done) return null

  const coverTurn = cover.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '-38deg'] })
  const pagesLift = pages.interpolate({ inputRange: [0, 1], outputRange: [0, -markH * 0.06] })
  const markScale = leave.interpolate({ inputRange: [0, 1], outputRange: [1, 1.25] })
  const wordRise = word.interpolate({ inputRange: [0, 1], outputRange: [14, 0] })

  return (
    <Animated.View
      onLayout={onLayout}
      pointerEvents={ready ? 'none' : 'auto'}
      style={[StyleSheet.absoluteFill, styles.root, { backgroundColor: BRAND.splashBackground, opacity: leave.interpolate({ inputRange: [0, 1], outputRange: [1, 0] }) }]}
    >
      <Animated.View style={{ width: markW, height: markH, transform: [{ scale: markScale }] }}>
        <Animated.Image source={BRAND.markPages} style={[styles.layer, { transform: [{ translateY: pagesLift }] }]} resizeMode="contain" />
        {/* Turn around the spine: move the pivot there, rotate, move back. */}
        <Animated.Image
          source={BRAND.markCover}
          style={[styles.layer, { transform: [{ perspective: 400 }, { translateX: spine }, { rotateY: coverTurn }, { translateX: -spine }] }]}
          resizeMode="contain"
        />
      </Animated.View>
      {/* Below the (centred) mark so the mark itself never moves from the native splash position. */}
      <View style={[StyleSheet.absoluteFill, styles.center]} pointerEvents="none">
        <View style={{ alignItems: 'center', transform: [{ translateY: markH / 2 + 40 }] }}>
        <Animated.Text style={[styles.word, { opacity: word, transform: [{ translateY: wordRise }] }]}>schola</Animated.Text>
        <Animated.Text style={[styles.tag, { opacity: tag }]}>{tr('PARENTS · STUDENTS')}</Animated.Text>
        </View>
      </View>
    </Animated.View>
  )
}

const styles = StyleSheet.create({
  root: { alignItems: 'center', justifyContent: 'center', zIndex: 1000, elevation: 1000 },
  layer: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 },
  center: { alignItems: 'center', justifyContent: 'center' },
  word: { color: '#FFFFFF', fontFamily: fonts.semibold, fontSize: 30, letterSpacing: 0.5 },
  tag: { color: BRAND.colors.green, fontFamily: fonts.semibold, fontSize: 11, letterSpacing: 4, marginTop: 2 },
})
