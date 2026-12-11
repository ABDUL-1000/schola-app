import { useSyncExternalStore } from 'react'
import AsyncStorage from '@react-native-async-storage/async-storage'
import type { Learner } from './api'

/**
 * Which child is playing Kids mode. Remembered on the phone, so the app opens on the
 * same child next time. Cleared when a parent signs out (see clearLearner).
 */

const KEY = 'learn:current'
let current: Pick<Learner, 'id' | 'name' | 'avatar'> | null = null
let loaded = false
const listeners = new Set<() => void>()
const emit = () => listeners.forEach((l) => l())

export async function loadLearner() {
  if (loaded) return current
  try {
    const raw = await AsyncStorage.getItem(KEY)
    current = raw ? JSON.parse(raw) : null
  } catch {
    current = null
  }
  loaded = true
  emit()
  return current
}

export function setLearner(l: Pick<Learner, 'id' | 'name' | 'avatar'> | null) {
  current = l ? { id: l.id, name: l.name, avatar: l.avatar } : null
  loaded = true
  emit()
  void (l ? AsyncStorage.setItem(KEY, JSON.stringify(current)) : AsyncStorage.removeItem(KEY)).catch(() => {})
}
export const clearLearner = () => setLearner(null)

export function useLearner() {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l)
      return () => listeners.delete(l)
    },
    () => current,
  )
}
