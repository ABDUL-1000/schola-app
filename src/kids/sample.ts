import type { MapStop } from './map'
import type { WorldKey } from './worlds'

/**
 * PREVIEW ONLY: example stops so the map can be seen before the lesson engine
 * (Phase 1) serves real lessons and progress from the server. Delete when it does.
 */
const titles: Record<WorldKey, string[]> = {
  sounds: ['s', 'a', 't', 'i', 'p', 'n', 'Review', 'Story: Sam sat', 'c / k', 'e', 'h', 'r', 'm', 'd', 'Review'],
  numbers: ['1, 2, 3', '4 and 5', 'Count to 5', '6, 7, 8', '9 and 10', 'Count to 10', 'Review', 'More or less', 'Shapes', 'Colours', 'Adding with mangoes', 'Review'],
  words: ['at, in, on', 'it, up, is', 'Review', 'cat, mat, sat', 'pin, tin, sip', 'pan, nap, tap', 'Story: The cat', 'sun, run, fun', 'Review'],
  stories: ['Sam sat', 'The big red bus', 'Tobi and the mango', 'Kiki counts', 'The rain song', 'Ada reads at night', 'Review'],
}

export function sampleStops(world: WorldKey): MapStop[] {
  return titles[world].map((title, i) => ({
    id: `${world}-${i}`,
    title,
    state: i < 3 ? 'done' : i === 3 ? 'current' : 'locked',
    stars: i < 3 ? [3, 2, 3][i] : undefined,
    kind: title.startsWith('Review') ? 'review' : title.startsWith('Story') || world === 'stories' ? 'story' : 'lesson',
  }))
}
