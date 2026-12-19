import { useRef, useState } from 'react'
import { Alert, Modal, Pressable, ScrollView, TextInput, View } from 'react-native'
import { KeyboardAvoidingView } from 'react-native-keyboard-controller'
import type { ScrollViewInstance } from 'react-native'
import { useLocalSearchParams } from 'expo-router'
import { Ionicons } from '@expo/vector-icons'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { api, errorText, get, post } from '@/core/api'
import { Button, Empty, Loading, Notice, PageHeader, Screen, Txt, useColors } from '@/core/ui'
import { fonts, radius, space } from '@/core/theme'
import { Markdown } from '@/features/markdown'

import { tr } from '@/core/i18n'
interface Status {
  available: boolean
  blocked: { reason: string; message: string } | null
  limit: number
  usedToday: number
  remaining: number
  className: string | null
  subjects: string[]
}
interface ChatSummary {
  id: string
  title: string
  subject: string | null
  updatedAt: string
}
interface Message {
  id: string
  role: 'user' | 'assistant'
  content: string
  createdAt: string
}
type ChatData = { chat: ChatSummary; messages: Message[] }

const STARTERS: { icon: keyof typeof Ionicons.glyphMap; title: string; prompt: string }[] = [
  { icon: 'create-outline', title: 'Solve a question', prompt: 'Solve this step by step: ' },
  { icon: 'bulb-outline', title: 'Explain a topic', prompt: 'Explain this topic simply with examples: ' },
  { icon: 'help-circle-outline', title: 'Quiz me', prompt: 'Quiz me with 5 questions, one at a time, on: ' },
  { icon: 'checkmark-done-outline', title: 'Check my answer', prompt: 'Check my working and tell me where I went wrong:\nQuestion: \nMy answer: ' },
]

/** The AI tutor: same chats and daily limit as on the student website (text only, to keep the app light). */
export default function Tutor() {
  const c = useColors()
  const qc = useQueryClient()
  const params = useLocalSearchParams<{ ask?: string; subject?: string }>()
  const [active, setActive] = useState<string | null>(null)
  const [subject, setSubject] = useState<string>(params.subject ?? '')
  const [text, setText] = useState(params.ask ?? '')
  const [pending, setPending] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [history, setHistory] = useState(false)
  const scroller = useRef<ScrollViewInstance>(null)

  const status = useQuery({ queryKey: ['ai-tutor', 'status'], queryFn: () => get<Status>('/student/ai-tutor/status') })
  const chats = useQuery({ queryKey: ['ai-tutor', 'chats'], queryFn: () => get<{ chats: ChatSummary[] }>('/student/ai-tutor/chats') })
  const chat = useQuery({ queryKey: ['ai-tutor', 'chat', active], enabled: !!active, queryFn: () => get<ChatData>(`/student/ai-tutor/chats/${active}`) })
  const messages = active ? (chat.data?.messages ?? []) : []

  const send = async () => {
    const t = text.trim()
    if (!t || pending) return
    setError(null)
    setPending(t)
    setText('')
    try {
      const r = await post<{ chat: ChatSummary; messages: Message[]; remaining: number }>('/student/ai-tutor/ask', { text: t, imageUrl: null, chatId: active, subject: subject || undefined })
      qc.setQueryData<ChatData>(['ai-tutor', 'chat', r.chat.id], (old) => (old ? { ...old, messages: [...old.messages, ...r.messages] } : { chat: r.chat, messages: r.messages }))
      setActive(r.chat.id)
    } catch (e) {
      setText(t)
      setError(errorText(e, 'The tutor could not answer. Please try again.'))
    }
    setPending(null)
    void qc.invalidateQueries({ queryKey: ['ai-tutor', 'chats'] })
    void qc.invalidateQueries({ queryKey: ['ai-tutor', 'status'] })
  }

  const remove = (id: string) =>
    Alert.alert(tr('Delete this chat?'), tr('This cannot be undone.'), [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          await api.delete(`/student/ai-tutor/chats/${id}`).catch(() => undefined)
          if (active === id) setActive(null)
          void qc.invalidateQueries({ queryKey: ['ai-tutor', 'chats'] })
        },
      },
    ])

  const s = status.data
  const blocked = s && (!s.available || s.blocked)

  return (
    <Screen scroll={false} padded={false} edges={['top', 'bottom']}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior="padding" automaticOffset>
        <View style={{ paddingHorizontal: space(4), paddingTop: space(2) }}>
          <PageHeader
            title={tr('AI Tutor')}
            subtitle={s ? tr('{{remaining}} of {{limit}} questions left today', { remaining: s.remaining, limit: s.limit }) : undefined}
            right={
              <View style={{ flexDirection: 'row', gap: space(3) }}>
                <Pressable onPress={() => setHistory(true)} accessibilityRole="button" accessibilityLabel={tr('Past chats')} hitSlop={8}>
                  <Ionicons name="time-outline" size={24} color={c.text} />
                </Pressable>
                <Pressable onPress={() => setActive(null)} accessibilityRole="button" accessibilityLabel={tr('New chat')} hitSlop={8}>
                  <Ionicons name="add-circle-outline" size={24} color={c.text} />
                </Pressable>
              </View>
            }
          />
        </View>

        <ScrollView ref={scroller} style={{ flex: 1 }} contentContainerStyle={{ padding: space(4), gap: space(3) }} onContentSizeChange={() => scroller.current?.scrollToEnd({ animated: true })} keyboardShouldPersistTaps="handled">
          {status.isLoading ? <Loading /> : null}
          {blocked ? <Notice tone="warning" text={s?.blocked?.message || tr('The AI tutor is not available for your school right now.')} /> : null}
          {!active && !blocked && s ? (
            <View style={{ gap: space(2) }}>
              <Txt variant="subtitle" weight="semibold">
                {tr('What do you need help with?')}
              </Txt>
              {STARTERS.map((st) => (
                <Pressable key={st.title} onPress={() => setText(st.prompt)} accessibilityRole="button" style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: space(3), padding: space(3), borderRadius: radius.md, backgroundColor: c.card, borderWidth: 1, borderColor: c.border, opacity: pressed ? 0.8 : 1 })}>
                  <Ionicons name={st.icon} size={22} color={c.primary} />
                  <Txt weight="semibold">{st.title}</Txt>
                </Pressable>
              ))}
            </View>
          ) : null}
          {active && chat.isLoading ? <Loading /> : null}
          {messages.map((m) => (
            <Bubble key={m.id} mine={m.role === 'user'} text={m.content} />
          ))}
          {pending ? (
            <>
              <Bubble mine text={pending} />
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: space(2) }}>
                <Ionicons name="sparkles" size={16} color={c.primary} />
                <Txt tone="muted">{tr('Thinking…')}</Txt>
              </View>
            </>
          ) : null}
          {error ? <Notice tone="danger" text={error} /> : null}
        </ScrollView>

        {!blocked ? (
          <View style={{ borderTopWidth: 1, borderTopColor: c.border, backgroundColor: c.card, padding: space(3), gap: space(2) }}>
            {s?.subjects.length ? (
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: space(1.5) }} keyboardShouldPersistTaps="handled">
                {['', ...s.subjects].map((sub) => {
                  const on = subject === sub
                  return (
                    <Pressable key={sub || 'any'} onPress={() => setSubject(sub)} style={{ paddingVertical: 4, paddingHorizontal: space(3), borderRadius: radius.pill, borderWidth: 1, borderColor: on ? c.primary : c.border, backgroundColor: on ? c.primarySoft : 'transparent' }}>
                      <Txt variant="small" style={{ color: on ? c.primary : c.muted }}>
                        {sub || 'Any subject'}
                      </Txt>
                    </Pressable>
                  )
                })}
              </ScrollView>
            ) : null}
            <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: space(2) }}>
              <TextInput
                value={text}
                onChangeText={setText}
                placeholder={tr('Ask your question…')}
                placeholderTextColor={c.muted}
                multiline
                maxLength={4000}
                style={{ flex: 1, maxHeight: 140, minHeight: 44, borderRadius: radius.md, borderWidth: 1, borderColor: c.border, paddingHorizontal: space(3), paddingVertical: space(2.5), color: c.text, fontFamily: fonts.regular, fontSize: 15, backgroundColor: c.appBg }}
              />
              <Pressable onPress={send} disabled={!text.trim() || !!pending || s?.remaining === 0} accessibilityRole="button" accessibilityLabel={tr('Send')} style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: c.primary, alignItems: 'center', justifyContent: 'center', opacity: !text.trim() || pending || s?.remaining === 0 ? 0.5 : 1 }}>
                <Ionicons name="arrow-up" size={22} color={c.white} />
              </Pressable>
            </View>
          </View>
        ) : null}
      </KeyboardAvoidingView>

      <Modal visible={history} animationType="slide" presentationStyle="pageSheet" onRequestClose={() => setHistory(false)}>
        <Screen>
          <PageHeader title={tr('Past chats')} right={<Button title={tr('Close')} variant="ghost" onPress={() => setHistory(false)} />} />
          {chats.isLoading ? (
            <Loading />
          ) : !chats.data?.chats.length ? (
            <Empty icon={<Ionicons name="chatbubbles-outline" size={36} color={c.muted} />} title={tr('No chats yet')} text={tr('Your questions to the tutor are saved here.')} />
          ) : (
            chats.data.chats.map((ch) => (
              <Pressable
                key={ch.id}
                onPress={() => {
                  setActive(ch.id)
                  if (ch.subject) setSubject(ch.subject)
                  setHistory(false)
                }}
                onLongPress={() => remove(ch.id)}
                style={{ flexDirection: 'row', alignItems: 'center', gap: space(3), padding: space(3), borderRadius: radius.md, backgroundColor: ch.id === active ? c.primarySoft : c.card }}
              >
                <View style={{ flex: 1, gap: 2 }}>
                  <Txt weight="semibold" numberOfLines={1}>
                    {ch.title}
                  </Txt>
                  <Txt variant="small" tone="muted">
                    {[ch.subject, new Date(ch.updatedAt).toLocaleDateString('en-NG', { day: 'numeric', month: 'short' })].filter(Boolean).join(' · ')}
                  </Txt>
                </View>
                <Pressable onPress={() => remove(ch.id)} accessibilityLabel={tr('Delete chat')} hitSlop={8}>
                  <Ionicons name="trash-outline" size={20} color={c.muted} />
                </Pressable>
              </Pressable>
            ))
          )}
        </Screen>
      </Modal>
    </Screen>
  )
}

function Bubble({ mine, text }: { mine?: boolean; text: string }) {
  const c = useColors()
  return (
    <View style={{ alignSelf: mine ? 'flex-end' : 'stretch', maxWidth: mine ? '85%' : '100%', backgroundColor: mine ? c.primary : c.card, borderRadius: radius.lg, padding: space(3), borderWidth: mine ? 0 : 1, borderColor: c.border }}>
      {mine ? <Txt style={{ color: c.white }}>{text}</Txt> : <Markdown text={text} />}
    </View>
  )
}
