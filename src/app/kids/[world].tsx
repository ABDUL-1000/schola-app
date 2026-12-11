import { useState } from 'react'
import { ScrollView, View, useWindowDimensions } from 'react-native'
import { router, useLocalSearchParams } from 'expo-router'
import { SafeAreaView } from 'react-native-safe-area-context'
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg'
import { BackButton, Bubble, KidText } from '@/kids/ui'
import { WorldMap } from '@/kids/map'
import type { MapStop } from '@/kids/map'
import { worldByKey } from '@/kids/worlds'
import { sampleStops } from '@/kids/sample'
import { kidColors } from '@/kids/theme'

/** One world's map: the winding path of lessons. */
export default function WorldScreen() {
  const { world: key } = useLocalSearchParams<{ world: string }>()
  const world = worldByKey(key)
  const { width, height } = useWindowDimensions()
  const mapWidth = Math.min(width, 560)
  const [said, setSaid] = useState(world.intro)

  const onStop = (s: MapStop) =>
    setSaid(s.state === 'locked' ? 'Finish the lessons before this one to open it!' : s.state === 'done' ? `You did "${s.title}"! Play it again soon.` : `"${s.title}" is next. Lessons are coming very soon!`)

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
        </View>
        <ScrollView contentContainerStyle={{ alignItems: 'center', paddingTop: 70, paddingBottom: 60 }}>
          <WorldMap world={world} stops={sampleStops(world.key)} width={mapWidth} onStop={onStop} />
          <KidText size="small" weight="medium" color={kidColors.inkSoft}>
            Preview map
          </KidText>
        </ScrollView>
      </SafeAreaView>
    </View>
  )
}
