import { useCallback, useMemo } from 'react'
import { ActivityIndicator, View } from 'react-native'
import { Redirect, router, useLocalSearchParams } from 'expo-router'
import { useQuery } from '@tanstack/react-query'
import { errorText } from '@/core/api'
import { Bubble, KidButton } from '@/kids/ui'
import { Mascot } from '@/kids/mascots'
import { Player } from '@/kids/player/player'
import { lessonsInWorld, loadLesson, sendAttempts, useCatalog, useRefreshLearn } from '@/kids/api'
import type { Attempt } from '@/kids/api'
import { useLearner } from '@/kids/learner'
import { flushQueue, queueAttempt } from '@/kids/offline'
import { worldByKey } from '@/kids/worlds'
import { kidColors } from '@/kids/theme'

import { tr } from '@/core/i18n'
/** Play a lesson. The result is saved on the phone first, then uploaded (now, or when back online). */
export default function LessonScreen() {
  const { id, world: key } = useLocalSearchParams<{ id: string; world: string }>()
  const world = worldByKey(key)
  const learner = useLearner()
  const refresh = useRefreshLearn()
  const catalog = useCatalog(learner?.id)
  const lesson = useQuery({
    queryKey: ['learn', 'lesson', id, learner?.id],
    enabled: !!learner && !!id,
    queryFn: () => loadLesson(id, learner!.id),
    staleTime: Infinity,
    retry: false,
  })

  const list = useMemo(() => lessonsInWorld(catalog.data, world.key), [catalog.data, world.key])
  const at = list.findIndex((l) => l.id === id)
  const next = at >= 0 ? list[at + 1] : undefined

  const onResult = useCallback(
    (a: Attempt) => {
      if (!learner) return
      void queueAttempt(learner.id, a)
        .then(() => flushQueue(sendAttempts))
        .finally(() => void refresh())
    },
    [learner, refresh],
  )

  if (!learner) return <Redirect href="/kids" />

  if (lesson.isLoading) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: world.sky[1], gap: 16 }}>
        <Mascot name={world.guide} mood="think" size={140} />
        <ActivityIndicator size="large" color={kidColors[`${world.tone}Depth`]} />
      </View>
    )
  }
  if (lesson.error || !lesson.data) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: world.sky[1], gap: 18, padding: 24 }}>
        <Mascot name={world.guide} mood="oops" size={150} />
        <Bubble text={errorText(lesson.error, "This lesson couldn't open.")} side="left" />
        <KidButton title={tr('Back to the map')} icon="map" color="ocean" onPress={() => router.back()} />
      </View>
    )
  }

  return (
    <Player
      lesson={lesson.data}
      world={world}
      learnerId={learner.id}
      previousStars={list[at]?.stars ?? 0}
      hasNext={!!next && !next.needsPlan}
      onResult={onResult}
      onExit={() => router.back()}
      onNext={() => next && router.replace({ pathname: '/kids/lesson/[id]', params: { id: next.id, world: world.key } })}
    />
  )
}
