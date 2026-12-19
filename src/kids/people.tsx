import { useState } from 'react'
import { Modal, Pressable, View } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { KidText, Raised } from './ui'
import { Mascot } from './mascots'
import type { MascotName } from './mascots'
import { kidColors, kidRadius, kidShadow } from './theme'
import type { Tone } from './theme'

import { tr } from '@/core/i18n'
/** Avatars a child can pick (same list as the server). The guides, or a colour with their initial. */
export const AVATARS = ['tobi', 'kiki', 'ada', 'sun', 'leaf', 'coral', 'grape', 'ocean', 'berry'] as const
const GUIDES: string[] = ['tobi', 'kiki', 'ada']

export function KidAvatar({ avatar, name, size = 72 }: { avatar: string | null | undefined; name: string; size?: number }) {
  const a = avatar ?? 'sun'
  if (GUIDES.includes(a)) {
    return (
      <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: kidColors.white, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
        <Mascot name={a as MascotName} size={size * 0.95} still />
      </View>
    )
  }
  const t = (AVATARS as readonly string[]).includes(a) ? (a as Tone) : 'sun'
  return (
    <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: kidColors[t], borderBottomWidth: 5, borderColor: kidColors[`${t}Depth` as keyof typeof kidColors], alignItems: 'center', justifyContent: 'center' }}>
      <KidText weight="bold" color={kidColors.white} style={{ fontSize: size * 0.45, lineHeight: size * 0.55 }}>
        {(name.trim().charAt(0) || '?').toUpperCase()}
      </KidText>
    </View>
  )
}

/** Sticker badges: an icon and colour for each sticker the server can award. */
export const STICKER_LOOK: Record<string, { icon: keyof typeof Ionicons.glyphMap; tone: Tone } | undefined> = {
  'first-lesson': { icon: 'rocket', tone: 'coral' },
  'five-lessons': { icon: 'ribbon', tone: 'ocean' },
  'ten-stars': { icon: 'star', tone: 'sun' },
  'three-days': { icon: 'flame', tone: 'coral' },
  'twenty-lessons': { icon: 'trophy', tone: 'grape' },
  'fifty-stars': { icon: 'sparkles', tone: 'sun' },
  'seven-days': { icon: 'calendar', tone: 'leaf' },
  'hundred-stars': { icon: 'diamond', tone: 'berry' },
}

export function StickerBadge({ k, earned, size = 56 }: { k: string; earned: boolean; size?: number }) {
  const look = STICKER_LOOK[k] ?? { icon: 'happy' as const, tone: 'sun' as Tone }
  return (
    <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: earned ? kidColors[look.tone] : kidColors.locked, borderBottomWidth: 4, borderColor: earned ? kidColors[`${look.tone}Depth` as keyof typeof kidColors] : kidColors.lockedDepth, alignItems: 'center', justifyContent: 'center' }}>
      <Ionicons name={earned ? look.icon : 'lock-closed'} size={size * 0.48} color={earned ? kidColors.white : kidColors.lockedDepth} />
    </View>
  )
}

/**
 * "Grown-ups only": a sum a young child can't do, before leaving Kids mode or changing
 * children. A new sum after each wrong answer.
 */
export function ParentGate({ open, onPass, onClose }: { open: boolean; onPass: () => void; onClose: () => void }) {
  const make = () => {
    const a = 6 + Math.floor(Math.random() * 4)
    const b = 4 + Math.floor(Math.random() * 6)
    return { a, b }
  }
  const [sum, setSum] = useState(make)
  const [typed, setTyped] = useState('')
  const [wrong, setWrong] = useState(false)

  const press = (d: string) => {
    const next = (typed + d).slice(0, 2)
    setTyped(next)
    setWrong(false)
    if (next.length === String(sum.a + sum.b).length) {
      if (Number(next) === sum.a + sum.b) {
        setTyped('')
        setSum(make())
        onPass()
      } else {
        setWrong(true)
        setTyped('')
        setSum(make())
      }
    }
  }
  const close = () => {
    setTyped('')
    setWrong(false)
    onClose()
  }

  return (
    <Modal visible={open} transparent animationType="fade" onRequestClose={close} supportedOrientations={['portrait', 'landscape']}>
      <Pressable onPress={close} style={{ flex: 1, backgroundColor: 'rgba(43,35,80,0.6)', alignItems: 'center', justifyContent: 'center', padding: 20 }}>
        <Pressable onPress={() => {}} style={[{ backgroundColor: kidColors.white, borderRadius: kidRadius.lg, padding: 22, gap: 14, width: 320, alignItems: 'center' }, kidShadow]}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <Ionicons name="lock-closed" size={20} color={kidColors.inkSoft} />
            <KidText weight="bold">{tr('Grown-ups only')}</KidText>
          </View>
          <KidText size="title" weight="bold">
            {sum.a} + {sum.b} = {typed || '?'}
          </KidText>
          {wrong ? (
            <KidText size="small" color={kidColors.coralDepth}>
              {tr('Not quite. Try this one.')}
            </KidText>
          ) : null}
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10, justifyContent: 'center', width: 260 }}>
            {['1', '2', '3', '4', '5', '6', '7', '8', '9', '0'].map((d) => (
              <Raised key={d} color="locked" radius={kidRadius.md} onPress={() => press(d)} label={d} faceStyle={{ width: 72, height: 56, backgroundColor: '#F4F2FA' }}>
                <KidText size="subtitle" weight="bold">
                  {d}
                </KidText>
              </Raised>
            ))}
          </View>
          <Pressable onPress={close} accessibilityRole="button" hitSlop={10}>
            <KidText size="small" color={kidColors.inkSoft}>
              {tr('Cancel')}
            </KidText>
          </Pressable>
        </Pressable>
      </Pressable>
    </Modal>
  )
}
