import { createAudioPlayer, setAudioModeAsync } from 'expo-audio'
import type { AudioPlayer } from 'expo-audio'
import * as Speech from 'expo-speech'
import * as Haptics from 'expo-haptics'

/**
 * The guide's voice.
 *  - Lesson words use the recorded computer voice made when the lesson was published
 *    (a Nigerian English voice), from the phone's copy when it's been downloaded.
 *  - Anything without a recording (praise, "try again", or no recording made) uses the
 *    phone's own voice, picking Nigerian or British English when the phone has one.
 * Only one thing is said at a time: starting to speak stops what was being said.
 */

let player: AudioPlayer | null = null
let turn = 0
let ready: Promise<void> | null = null
let language: string | undefined

function setup() {
  if (!ready) {
    ready = (async () => {
      try {
        await setAudioModeAsync({ playsInSilentMode: true, interruptionMode: 'duckOthers' })
      } catch {
        // Old phones: play anyway.
      }
      try {
        const voices = await Speech.getAvailableVoicesAsync()
        const has = (code: string) => voices.some((v) => v.language?.toLowerCase().replace('_', '-') === code)
        language = ['en-ng', 'en-gb', 'en-us'].find(has)
      } catch {
        language = undefined
      }
    })()
  }
  return ready
}

/** Stop talking now. */
export function stopSpeaking() {
  turn++
  try {
    player?.pause()
  } catch {
    // already gone
  }
  Speech.stop()
}

function phoneVoice(text: string, me: number) {
  return new Promise<void>((resolve) => {
    if (me !== turn) return resolve()
    Speech.speak(text, { language, rate: 0.9, pitch: 1.1, onDone: () => resolve(), onStopped: () => resolve(), onError: () => resolve() })
  })
}

function recording(uri: string, me: number) {
  return new Promise<boolean>((resolve) => {
    try {
      if (!player) player = createAudioPlayer(null)
      const p = player
      let settled = false
      const finish = (ok: boolean) => {
        if (settled) return
        settled = true
        sub.remove()
        clearTimeout(guard)
        resolve(ok)
      }
      const sub = p.addListener('playbackStatusUpdate', (s) => {
        if (me !== turn) return finish(true)
        if (s.didJustFinish) finish(true)
      })
      // A file that never loads: give up and use the phone's voice.
      const guard = setTimeout(() => finish(p.currentTime > 0), 15_000)
      p.replace({ uri })
      p.play()
    } catch {
      resolve(false)
    }
  })
}

/**
 * Say something, and resolve when it's been said (or was cut off by something newer).
 * `audio` is the lesson's text → recording list.
 */
export async function speak(text: string | undefined, audio?: Record<string, string>) {
  const words = text?.trim()
  if (!words) return
  stopSpeaking()
  const me = turn
  await setup()
  if (me !== turn) return
  const uri = audio?.[words]
  if (uri && (await recording(uri, me))) return
  await phoneVoice(words, me)
}

/** A tap of the phone for right and wrong answers (nothing on phones without it). */
export const buzz = {
  right: () => void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {}),
  wrong: () => void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning).catch(() => {}),
  tap: () => void Haptics.selectionAsync().catch(() => {}),
}

/** Free the player when Kids mode closes. */
export function releaseVoice() {
  stopSpeaking()
  try {
    player?.remove()
  } catch {
    // already gone
  }
  player = null
}
