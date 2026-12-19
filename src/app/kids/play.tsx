import { useEffect, useMemo, useState } from 'react'
import { ActivityIndicator, BackHandler, Modal, Pressable, ScrollView, View, useWindowDimensions } from 'react-native'
import { Redirect, router } from 'expo-router'
import { SafeAreaView } from 'react-native-safe-area-context'
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg'
import { Ionicons } from '@expo/vector-icons'
import { useNetInfo } from '@react-native-community/netinfo'
import { errorText } from '@/core/api'
import { Bubble, KidButton, KidText, Raised } from '@/kids/ui'
import { Mascot, MASCOTS } from '@/kids/mascots'
import { KidAvatar, ParentGate, STICKER_LOOK, StickerBadge } from '@/kids/people'
import { useCatalog } from '@/kids/api'
import type { Sticker } from '@/kids/api'
import { useLearner } from '@/kids/learner'
import { cached, keepCopy } from '@/kids/offline'
import { WORLDS } from '@/kids/worlds'
import { kidColors, kidRadius, kidShadow } from '@/kids/theme'
import { speak } from '@/kids/voice'

import { tr } from '@/core/i18n'
/** Kids home: the child's rewards, and the worlds to play in. Leaving needs a grown-up. */
export default function KidsPlay() {
  const learner = useLearner()
  const { width, height } = useWindowDimensions()
  const catalog = useCatalog(learner?.id)
  const net = useNetInfo()
  const [gate, setGate] = useState(false)
  const [said, setSaid] = useState<string | null>(null)
  const [newSticker, setNewSticker] = useState<Sticker | null>(null)
  const wide = width >= 700
  const cardW = wide ? Math.min(320, (width - 80) / 2) : width - 48

  // Android back button: ask a grown-up first.
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      setGate(true)
      return true
    })
    return () => sub.remove()
  }, [])

  // Lessons per world (a world can have more than one course).
  const worlds = useMemo(
    () =>
      WORLDS.map((w) => {
        const courses = (catalog.data?.courses ?? []).filter((c) => c.world === w.key)
        return { world: w, total: courses.reduce((n, c) => n + c.total, 0), completed: courses.reduce((n, c) => n + c.completed, 0) }
      }),
    [catalog.data],
  )
  const rewards = catalog.data?.rewards

  // A sticker earned since last time: show it off.
  useEffect(() => {
    if (!rewards || !learner) return
    const key = `stickers:${learner.id}`
    void cached<string[]>(key).then((seen) => {
      const have = rewards.stickers.map((s) => s.key)
      if (seen) {
        const fresh = rewards.stickers.find((s) => !seen.includes(s.key))
        if (fresh) {
          setNewSticker(fresh)
          void speak(`You got a new sticker! ${fresh.title}!`)
        }
      }
      void keepCopy(key, have)
    })
  }, [rewards, learner])

  if (!learner) return <Redirect href="/kids" />

  const hello = said ?? (rewards?.streak && rewards.streak > 1 ? `${rewards.streak} days in a row, ${learner.name}! Where shall we go?` : `Hi ${learner.name}! Where shall we go today?`)

  return (
    <View style={{ flex: 1, backgroundColor: kidColors.paper }}>
      <Svg width={width} height={Math.min(height, 320)} style={{ position: 'absolute' }}>
        <Defs>
          <LinearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={kidColors.sky} />
            <Stop offset="1" stopColor={kidColors.paper} />
          </LinearGradient>
        </Defs>
        <Rect width={width} height={320} fill="url(#sky)" />
      </Svg>
      <SafeAreaView edges={['top']} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={{ padding: 20, gap: 18, paddingBottom: 48 }}>
          {/* Who's playing, and their rewards */}
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
            <Pressable onPress={() => setGate(true)} accessibilityRole="button" accessibilityLabel={tr('Change child (grown-ups)')} style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
              <KidAvatar avatar={learner.avatar} name={learner.name} size={56} />
              <KidText size="subtitle" weight="bold">
                {learner.name}
              </KidText>
            </Pressable>
            <View style={{ flex: 1 }} />
            <Chip icon="star" color={kidColors.star} value={rewards?.stars ?? 0} label="stars" />
            <Chip icon="ellipse" color={kidColors.sunDepth} value={rewards?.coins ?? 0} label="coins" />
            <Chip icon="flame" color={kidColors.coral} value={rewards?.streak ?? 0} label={tr('days in a row')} />
          </View>

          {net.isConnected === false ? (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, alignSelf: 'flex-start', backgroundColor: kidColors.white, borderRadius: kidRadius.pill, paddingHorizontal: 14, paddingVertical: 6 }}>
              <Ionicons name="cloud-offline" size={18} color={kidColors.inkSoft} />
              <KidText size="small" color={kidColors.inkSoft}>
                {tr('No internet: playing saved lessons')}
              </KidText>
            </View>
          ) : null}

          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <Mascot name="tobi" size={wide ? 150 : 110} />
            <View style={{ flex: 1 }}>
              <Bubble text={hello} />
            </View>
          </View>

          {catalog.isLoading ? (
            <ActivityIndicator size="large" color={kidColors.oceanDepth} />
          ) : catalog.error ? (
            <View style={{ gap: 12, alignItems: 'center' }}>
              <KidText center color={kidColors.coralDepth}>
                {errorText(catalog.error, 'Could not load the lessons')}
              </KidText>
              <KidButton title={tr('Try again')} icon="refresh" color="ocean" onPress={() => void catalog.refetch()} />
            </View>
          ) : (
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 20, justifyContent: 'center' }}>
              {worlds.map(({ world: w, total, completed }) => {
                const ready = total > 0
                return (
                  <Raised
                    key={w.key}
                    color={ready ? w.tone : 'locked'}
                    onPress={() => {
                      if (ready) router.push({ pathname: '/kids/world/[world]', params: { world: w.key } })
                      else {
                        setSaid(`${w.name} is coming soon!`)
                        void speak(`${w.name} is coming soon!`)
                      }
                    }}
                    label={w.name}
                    style={{ width: cardW }}
                    faceStyle={{ padding: 18, flexDirection: 'row', gap: 12, justifyContent: 'flex-start' }}
                  >
                    <Mascot name={w.guide} size={86} still />
                    <View style={{ flex: 1, gap: 6 }}>
                      <KidText size="subtitle" weight="bold" color={ready ? kidColors.white : kidColors.inkSoft}>
                        {w.name}
                      </KidText>
                      <KidText size="small" weight="medium" color={ready ? kidColors.white : kidColors.inkSoft}>
                        {ready ? `with ${MASCOTS[w.guide].name} · ${completed} of ${total} done` : 'Coming soon'}
                      </KidText>
                      {ready ? (
                        <View style={{ height: 10, borderRadius: 5, backgroundColor: 'rgba(255,255,255,0.35)', overflow: 'hidden' }}>
                          <View style={{ width: `${(completed / total) * 100}%`, height: '100%', backgroundColor: kidColors.white, borderRadius: 5 }} />
                        </View>
                      ) : null}
                    </View>
                  </Raised>
                )
              })}
            </View>
          )}

          {/* Stickers to collect */}
          {rewards ? (
            <View style={[{ backgroundColor: kidColors.white, borderRadius: kidRadius.lg, padding: 18, gap: 12 }, kidShadow]}>
              <KidText weight="bold">{tr('My stickers')}</KidText>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 14 }}>
                {rewards.allStickers.map((s) => {
                  const earned = rewards.stickers.some((x) => x.key === s.key)
                  return (
                    <Pressable key={s.key} onPress={() => { const t = earned ? s.title : `Not yet: ${s.title}`; setSaid(t); void speak(t) }} accessibilityRole="button" accessibilityLabel={`${s.title}${earned ? '' : ', not yet'}`} style={{ alignItems: 'center', width: 76, gap: 4 }}>
                      <StickerBadge k={s.key} earned={earned} />
                      <KidText size="small" center color={earned ? kidColors.ink : kidColors.inkSoft} style={{ fontSize: 12, lineHeight: 15 }}>
                        {s.title}
                      </KidText>
                    </Pressable>
                  )
                })}
              </View>
            </View>
          ) : null}
        </ScrollView>
      </SafeAreaView>

      <ParentGate
        open={gate}
        onClose={() => setGate(false)}
        onPass={() => {
          setGate(false)
          if (router.canGoBack()) router.back()
          else router.replace('/kids')
        }}
      />

      <Modal visible={!!newSticker} transparent animationType="fade" onRequestClose={() => setNewSticker(null)} supportedOrientations={['portrait', 'landscape']}>
        <Pressable onPress={() => setNewSticker(null)} style={{ flex: 1, backgroundColor: 'rgba(43,35,80,0.6)', alignItems: 'center', justifyContent: 'center', padding: 20 }}>
          {newSticker ? (
            <View style={[{ backgroundColor: kidColors.white, borderRadius: kidRadius.xl, padding: 26, alignItems: 'center', gap: 14, width: 320 }, kidShadow]}>
              <KidText size="title" weight="bold" center>
                {tr('New sticker!')}
              </KidText>
              <StickerBadge k={newSticker.key} earned size={120} />
              <KidText size="subtitle" weight="semibold" center>
                {newSticker.title}
              </KidText>
              <KidButton title={tr('Yay!')} color={STICKER_LOOK[newSticker.key]?.tone ?? 'sun'} onPress={() => setNewSticker(null)} />
            </View>
          ) : null}
        </Pressable>
      </Modal>
    </View>
  )
}

function Chip({ icon, color, value, label }: { icon: keyof typeof Ionicons.glyphMap; color: string; value: number; label: string }) {
  return (
    <View accessible accessibilityLabel={`${value} ${label}`} style={[{ flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: kidColors.white, borderRadius: kidRadius.pill, paddingHorizontal: 14, paddingVertical: 8 }, kidShadow]}>
      <Ionicons name={icon} size={20} color={color} />
      <KidText weight="bold">{value}</KidText>
    </View>
  )
}
