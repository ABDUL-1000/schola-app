import { ExpoSpeechRecognitionModule } from 'expo-speech-recognition'
import NetInfo from '@react-native-community/netinfo'
import { File } from 'expo-file-system'
import { api } from '@/core/api'
import { getSession } from '@/core/session'
import type { Hearing } from './engine'
import { stopSpeaking } from './voice'

/**
 * Listening to the child ("say it" steps).
 * One listening session does both jobs:
 *  - the phone's speech recognition guesses the words (free; works offline on many phones);
 *  - on iOS and Android 13+ it also saves a short WAV. When the server can score speech
 *    (Azure) and we're online, the WAV is sent for a pronunciation score, which is much
 *    better for single sounds like "sss". The file is deleted straight afterwards.
 * If neither works (no mic permission, no recognizer), `canListen` says so and the step
 * falls back to the "I said it!" button.
 */

const base = () => (getSession()?.role === 'STUDENT' ? '/student/learning' : '/guardian/learning')
const LANG = 'en-GB'
const BROKEN = ['network', 'not-allowed', 'service-not-allowed', 'language-not-supported', 'audio-capture', 'busy']

export type ListenReady = 'yes' | 'no-permission' | 'unavailable'

export async function canListen(): Promise<ListenReady> {
  try {
    const rec = ExpoSpeechRecognitionModule.isRecognitionAvailable()
    const wav = ExpoSpeechRecognitionModule.supportsRecording()
    if (!rec && !wav) return 'unavailable'
    const p = await ExpoSpeechRecognitionModule.requestPermissionsAsync()
    return p.granted ? 'yes' : 'no-permission'
  } catch {
    return 'unavailable'
  }
}

/**
 * Listen once. Resolves with what was heard after the child stops talking (or after 7 s).
 * `onLevel` gets the loudness 0–1 for the listening animation.
 */
export function listen({ expect, scoring, learnerId, onLevel }: { expect: string; scoring: boolean; learnerId: string; onLevel?: (v: number) => void }) {
  let finish: (h: Hearing) => void = () => {}
  const done = new Promise<Hearing>((r) => (finish = r))
  const guesses = new Set<string>()
  let wav: string | null = null
  let ended = false
  const subs: { remove: () => void }[] = []

  const end = async () => {
    if (ended) return
    ended = true
    clearTimeout(cap)
    subs.forEach((s) => s.remove())
    const device: Hearing = { by: 'device', guesses: [...guesses] }
    const online = (await NetInfo.fetch()).isConnected !== false
    if (scoring && wav && online) {
      try {
        const form = new FormData()
        form.append('learnerId', learnerId)
        form.append('expect', expect)
        form.append('audio', { uri: wav, name: 'say.wav', type: 'audio/wav' } as unknown as Blob)
        const r = (await api.post(`${base()}/listen`, form, { headers: { 'Content-Type': 'multipart/form-data' }, timeout: 25_000 })).data.data as { status: 'ok' | 'quiet'; heard: string; score: number }
        finish({ by: 'azure', status: r.status, heard: r.heard, score: r.score })
      } catch {
        finish(device) // server busy / offline mid-way: use the phone's guesses
      }
    } else {
      finish(device)
    }
    if (wav) {
      try {
        new File(wav).delete() // never keep children's recordings
      } catch {
        // already gone
      }
    }
  }

  subs.push(
    ExpoSpeechRecognitionModule.addListener('result', (e) => e.results.forEach((r) => r.transcript && guesses.add(r.transcript))),
    ExpoSpeechRecognitionModule.addListener('audioend', (e) => {
      if (e.uri) wav = e.uri
    }),
    ExpoSpeechRecognitionModule.addListener('volumechange', (e) => onLevel?.(Math.max(0, Math.min(1, e.value / 10)))),
    ExpoSpeechRecognitionModule.addListener('error', (e) => {
      // Listening can't work here (offline without on-device recognition, mic busy, no permission):
      // the step switches to the "I said it!" button. "no-speech" / "no-match" end normally
      // instead: Azure may still hear a sound the recognizer didn't.
      if (BROKEN.includes(e.error) && !(scoring && wav)) {
        ended = true
        clearTimeout(cap)
        subs.forEach((x) => x.remove())
        finish({ by: 'none' })
        return
      }
      setTimeout(() => void end(), 400)
    }),
    ExpoSpeechRecognitionModule.addListener('end', () => setTimeout(() => void end(), 200)),
  )

  stopSpeaking()
  const canSave = scoring && ExpoSpeechRecognitionModule.supportsRecording()
  ExpoSpeechRecognitionModule.start({
    lang: LANG,
    interimResults: false,
    maxAlternatives: 5,
    continuous: false,
    contextualStrings: [expect],
    volumeChangeEventOptions: { enabled: !!onLevel, intervalMillis: 120 },
    recordingOptions: canSave ? { persist: true, outputSampleRate: 16000, outputEncoding: 'pcmFormatInt16' } : undefined,
    androidIntentOptions: { EXTRA_SPEECH_INPUT_COMPLETE_SILENCE_LENGTH_MILLIS: 1200 },
  })
  const cap = setTimeout(() => ExpoSpeechRecognitionModule.stop(), 7000)

  return {
    done,
    /** Stop listening now and use what was heard so far. */
    stop: () => ExpoSpeechRecognitionModule.stop(),
    /** Throw it away (leaving the step). */
    cancel: () => {
      ended = true
      clearTimeout(cap)
      subs.forEach((s) => s.remove())
      ExpoSpeechRecognitionModule.abort()
    },
  }
}
