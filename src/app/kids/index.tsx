import { useState } from 'react'
import { ScrollView, View, useWindowDimensions } from 'react-native'
import { router } from 'expo-router'
import { SafeAreaView } from 'react-native-safe-area-context'
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg'
import { BackButton, Bubble, KidText, Raised } from '@/kids/ui'
import { Mascot, MASCOTS } from '@/kids/mascots'
import type { Mood } from '@/kids/mascots'
import { WORLDS } from '@/kids/worlds'
import { kidColors } from '@/kids/theme'

const MOODS: Mood[] = ['happy', 'cheer', 'think', 'oops']

/**
 * Kids mode home: pick a world. (Phase 2 adds the child picker and parent gate in front
 * of this, and real progress on each world.)
 */
export default function KidsHome() {
  const { width } = useWindowDimensions()
  const [mood, setMood] = useState(0)
  const wide = width >= 700
  const cardW = wide ? Math.min(300, (width - 80) / 2) : width - 48

  return (
    <View style={{ flex: 1, backgroundColor: kidColors.paper }}>
      {/* Sky */}
      <Svg width={width} height={300} style={{ position: 'absolute' }}>
        <Defs>
          <LinearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={kidColors.sky} />
            <Stop offset="1" stopColor={kidColors.paper} />
          </LinearGradient>
        </Defs>
        <Rect width={width} height={300} fill="url(#sky)" />
      </Svg>
      <SafeAreaView edges={['top']} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={{ padding: 24, gap: 20, paddingBottom: 48 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 16 }}>
            <BackButton onPress={() => router.back()} />
            <KidText size="title" weight="bold">
              Let&apos;s learn!
            </KidText>
          </View>

          {/* Tobi says hello. Tap him to see his other faces (how he reacts in lessons). */}
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <Raised color="locked" onPress={() => setMood((m) => (m + 1) % MOODS.length)} radius={80} label="Tap Tobi" faceStyle={{ backgroundColor: 'transparent' }} style={{ backgroundColor: 'transparent', shadowOpacity: 0, elevation: 0 }}>
              <Mascot name="tobi" mood={MOODS[mood]} size={wide ? 170 : 130} />
            </Raised>
            <View style={{ flex: 1 }}>
              <Bubble text={["Hi! I'm Tobi. Where shall we go today?", 'Yay! Well done!', 'Hmm, let me think…', 'Oops! Try again!'][mood]} />
            </View>
          </View>

          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 20, justifyContent: 'center' }}>
            {WORLDS.map((w) => (
              <Raised key={w.key} color={w.tone} onPress={() => router.push({ pathname: '/kids/[world]', params: { world: w.key } })} label={w.name} style={{ width: cardW }} faceStyle={{ padding: 18, flexDirection: 'row', gap: 12, justifyContent: 'flex-start' }}>
                <Mascot name={w.guide} size={90} still />
                <View style={{ flex: 1, gap: 4 }}>
                  <KidText size="subtitle" weight="bold" color={kidColors.white}>
                    {w.name}
                  </KidText>
                  <KidText size="small" weight="medium" color={kidColors.white}>
                    with {MASCOTS[w.guide].name} · ages {w.ages}
                  </KidText>
                </View>
              </Raised>
            ))}
          </View>

          <KidText size="small" weight="medium" color={kidColors.inkSoft} center>
            Preview: the lessons are on their way.
          </KidText>
        </ScrollView>
      </SafeAreaView>
    </View>
  )
}
