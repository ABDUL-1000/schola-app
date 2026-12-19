import { useEffect, useMemo, useRef, useState } from 'react'
import { ActivityIndicator, ScrollView, View, useWindowDimensions } from 'react-native'
import type { ScrollViewInstance } from 'react-native'
import { Redirect, router, useLocalSearchParams } from 'expo-router'
import { SafeAreaView } from 'react-native-safe-area-context'
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg'
import { BackButton, Bubble, KidButton, KidText } from '@/kids/ui'
import { ParentGate } from '@/kids/people'
import { WorldMap } from '@/kids/map'
import type { MapStop } from '@/kids/map'
import { worldByKey } from '@/kids/worlds'
import { lessonsInWorld, prefetchLessons, useCatalog } from '@/kids/api'
import { useLearner } from '@/kids/learner'
import { kidColors } from '@/kids/theme'
import { speak } from '@/kids/voice'

import { tr } from '@/core/i18n'
/** One world's map: the winding path of real lessons, with the next one bouncing. */
export default function WorldScreen() {
  const { world: key } = useLocalSearchParams<{ world: string }>()
  const world = worldByKey(key)
  const learner = useLearner()
  const catalog = useCatalog(learner?.id)
  const { width, height } = useWindowDimensions()
  const mapWidth = Math.min(width, 560)
  const [said, setSaid] = useState(world.intro)
  const scroll = useRef<ScrollViewInstance>(null)
  // A paid lesson was tapped: offer grown-ups the way to the plans (behind the gate).
  const [askGrownUp, setAskGrownUp] = useState(false)
  const [gate, setGate] = useState(false)

  const lessons = useMemo(() => lessonsInWorld(catalog.data, world.key), [catalog.data, world.key])
  const stops: MapStop[] = lessons.map((l) => ({
    id: l.id,
    title: l.title,
    state: l.state === 'open' ? 'current' : l.state,
    stars: l.stars,
    kind: l.kind === 'STORY' ? 'story' : l.kind === 'REVIEW' ? 'review' : 'lesson',
    paid: l.needsPlan,
  }))
  const current = stops.findIndex((s) => s.state === 'current')

  useEffect(() => {
    void speak(world.intro)
  }, [world.intro])

  // Save the lessons a child can play next, so they still work with no internet.
  useEffect(() => {
    if (!learner || !lessons.length) return
    const from = Math.max(0, lessons.findIndex((l) => l.state === 'open'))
    const ids = lessons.filter((l, i) => !l.needsPlan && (l.state === 'done' || i >= from) && i < from + 4).map((l) => l.id)
    void prefetchLessons(ids, learner.id)
  }, [lessons, learner])

  if (!learner) return <Redirect href="/kids" />

  const onStop = (s: MapStop) => {
    const words = s.paid ? 'This one is part of Schola Learn. Ask a grown-up to open it for you!' : s.state === 'locked' ? 'Finish the lesson before this one to open it!' : null
    setAskGrownUp(!!s.paid)
    if (words) {
      setSaid(words)
      void speak(words)
      return
    }
    router.push({ pathname: '/kids/lesson/[id]', params: { id: s.id, world: world.key } })
  }

  return (
    <View style={{ flex: 1, backgroundColor: world.ground }}>
      <Svg width={width} height={height} style={{ position: 'absolute' }}>
        <Defs>
          <LinearGradient id="land" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={world.sky[0]} />
            <Stop offset="0.35" stopColor={world.sky[1]} />
            <Stop offset="1" stopColor={world.ground} />
          </LinearGradient>
        </Defs>
        <Rect width={width} height={height} fill="url(#land)" />
      </Svg>
      <SafeAreaView edges={['top']} style={{ flex: 1 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 16, paddingHorizontal: 20, paddingTop: 8 }}>
          <BackButton onPress={() => router.back()} />
          <KidText size="title" weight="bold">
            {world.name}
          </KidText>
        </View>
        <View style={{ paddingHorizontal: 20, paddingTop: 12, alignItems: 'flex-start' }}>
          <Bubble text={said} side="left" />
          {askGrownUp ? (
            <View style={{ marginTop: 10, width: 300, maxWidth: '100%' }}>
              <KidButton title={tr('Grown-ups: open all lessons')} color="sun" icon="key" onPress={() => setGate(true)} />
            </View>
          ) : null}
        </View>
        {catalog.isLoading ? (
          <ActivityIndicator size="large" color={kidColors.white} style={{ marginTop: 40 }} />
        ) : !stops.length ? (
          <KidText center style={{ marginTop: 40 }}>
            {tr('Lessons are coming soon!')}
          </KidText>
        ) : (
          <ScrollView
            ref={scroll}
            contentContainerStyle={{ alignItems: 'center', paddingTop: 70, paddingBottom: 60 }}
            // Start with the next lesson in view.
            onContentSizeChange={() => {
              if (current > 2) scroll.current?.scrollTo({ y: Math.max(0, 70 + 40 + current * 120 - height / 3), animated: false })
            }}
          >
            <WorldMap world={world} stops={stops} width={mapWidth} onStop={onStop} />
          </ScrollView>
        )}
      </SafeAreaView>
      <ParentGate
        open={gate}
        onClose={() => setGate(false)}
        onPass={() => {
          setGate(false)
          router.push({ pathname: '/parent/learning', params: { buy: 'KIDS', learner: learner.id } })
        }}
      />
    </View>
  )
}
