import { sendAttempts } from './api'
import { clearLearner } from './learner'
import { clearOffline, flushQueue } from './offline'
import { releaseVoice } from './voice'

/** On sign-out: try (briefly) to upload results still waiting, then clear Kids mode from the phone. */
export async function signOutOfLearn() {
  releaseVoice()
  await Promise.race([flushQueue(sendAttempts).catch(() => 0), new Promise((r) => setTimeout(r, 5000))])
  clearLearner()
  await clearOffline()
}
