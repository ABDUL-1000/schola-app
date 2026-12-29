import { useCallback, useEffect, useRef, useState } from 'react'
import { Alert, Image, Modal, Pressable, ScrollView, View } from 'react-native'
import { router, useLocalSearchParams } from 'expo-router'
import type { Href } from 'expo-router'
import { Ionicons } from '@expo/vector-icons'
import { useQueryClient } from '@tanstack/react-query'
import { errorText } from '@/core/api'
import { Badge, Button, Card, Loading, Notice, PageHeader, Screen, Txt, useColors } from '@/core/ui'
import { radius, space } from '@/core/theme'
import { Markdown } from '@/features/markdown'
import { checkAnswer, clock, explainQuestion, saveAnswers, submitPractice, useSession } from '@/features/student/practice'
import type { FinishedSession, LiveSession, Question } from '@/features/student/practice'
import { flipX } from '@/core/rtl'
import { ScientificCalculator, initCalc } from '@/features/calculator/calculator'
import type { CalcState } from '@/features/calculator/calculator'

import { tr } from '@/core/i18n'
/** One CBT test: answering it, or the score and review once it's submitted. */
export default function PracticeSession() {
  const { id } = useLocalSearchParams<{ id: string }>()
  const session = useSession(id)
  if (session.isLoading) return <Screen><Loading /></Screen>
  if (session.error || !session.data)
    return (
      <Screen>
        <PageHeader title={tr('Practice')} onBack={() => router.back()} />
        <Notice tone="danger" text={errorText(session.error, "Couldn't open this test")} />
      </Screen>
    )
  return session.data.finished ? <Review s={session.data} /> : <Live key={session.data.id} s={session.data} />
}

type Checked = Record<string, { answer: string; correct: boolean; solution: string | null }>

function Live({ s }: { s: LiveSession }) {
  const c = useColors()
  const qc = useQueryClient()
  const practice = s.mode === 'PRACTICE'
  const [index, setIndex] = useState(0)
  const [picked, setPicked] = useState<Record<string, string>>(s.picked ?? {})
  const [checked, setChecked] = useState<Checked>(() => Object.fromEntries(s.questions.filter((q) => q.checked && q.answer).map((q) => [q.id, { answer: q.answer!, correct: s.picked?.[q.id] === q.answer, solution: q.solution ?? null }])))
  const [checking, setChecking] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [grid, setGrid] = useState(false)
  // Teacher quizzes: only when the teacher allowed it. Past questions and AI practice: always.
  const canCalc = s.allowCalculator !== false
  const [calcOpen, setCalcOpen] = useState(false)
  const [calc, setCalc] = useState<CalcState>(() => initCalc())
  const done = useRef(false)

  // Timer, from the server's remaining time when the test opened.
  const [deadline] = useState(() => (s.remainingSec !== null ? Date.now() + s.remainingSec * 1000 : null))
  const [now, setNow] = useState(() => Date.now())
  const left = deadline ? Math.max(0, Math.round((deadline - now) / 1000)) : null

  // Save picks as we go (exam mode), so a lost connection or closed app keeps them.
  const first = useRef(true)
  useEffect(() => {
    if (practice) return
    if (first.current) {
      first.current = false
      return
    }
    const t = setTimeout(() => void saveAnswers(s.id, picked).catch(() => undefined), 1200)
    return () => clearTimeout(t)
  }, [picked, practice, s.id])

  const submit = useCallback(
    async (auto = false) => {
      if (done.current) return
      done.current = true
      setSubmitting(true)
      setError(null)
      try {
        const r = await submitPractice(s.id, picked)
        qc.setQueryData(['practice', 'session', s.id], r)
        void qc.invalidateQueries({ queryKey: ['practice', 'hub'] })
        void qc.invalidateQueries({ queryKey: ['ai-tutor', 'status'] })
        if (auto) Alert.alert(tr('Time\'s up!'), tr('Your answers were submitted.'))
      } catch (e) {
        done.current = false
        setError(errorText(e, "Couldn't submit. Check your connection and try again."))
      }
      setSubmitting(false)
    },
    [picked, qc, s.id],
  )

  // Tick each second; when time runs out, submit what's picked.
  const submitRef = useRef(submit)
  useEffect(() => {
    submitRef.current = submit
  }, [submit])
  useEffect(() => {
    if (!deadline) return
    const t = setInterval(() => {
      setNow(Date.now())
      if (Date.now() >= deadline) {
        clearInterval(t)
        void submitRef.current(true)
      }
    }, 1000)
    return () => clearInterval(t)
  }, [deadline])

  const total = s.questions.length
  const q = s.questions[index]
  const answered = Object.keys(picked).length
  const mine = picked[q.id]
  const result = checked[q.id]

  const pick = async (key: string) => {
    if (submitting) return
    if (!practice) {
      setPicked((p) => (p[q.id] === key ? Object.fromEntries(Object.entries(p).filter(([k]) => k !== q.id)) : { ...p, [q.id]: key }))
      return
    }
    if (result || checking) return
    setPicked((p) => ({ ...p, [q.id]: key }))
    setChecking(true)
    try {
      const r = await checkAnswer(s.id, q.id, key)
      setChecked((x) => ({ ...x, [q.id]: { answer: r.answer, correct: r.correct, solution: r.solution } }))
    } catch (e) {
      setPicked((p) => Object.fromEntries(Object.entries(p).filter(([k]) => k !== q.id)))
      setError(errorText(e, "Couldn't check that answer"))
    }
    setChecking(false)
  }

  const confirmSubmit = () => {
    const skipped = total - answered
    Alert.alert(tr('Submit your answers?'), skipped ? tr('You haven\'t answered {{skipped}} question{{value}}.', { skipped: skipped, value: skipped === 1 ? '' : 's' }) : tr('You answered every question.'), [
      { text: 'Keep going', style: 'cancel' },
      { text: 'Submit', onPress: () => void submit() },
    ])
  }

  const leave = () =>
    practice || !deadline
      ? router.back()
      : Alert.alert(tr('Leave this test?'), tr('Your answers are saved, but the timer keeps running. You can come back from Practice.'), [
          { text: 'Stay', style: 'cancel' },
          { text: 'Leave', style: 'destructive', onPress: () => router.back() },
        ])

  const low = left !== null && left <= 60
  return (
    <Screen scroll={false} padded={false} edges={['top', 'bottom']}>
      <View style={{ paddingHorizontal: space(4), paddingTop: space(2), gap: space(2) }}>
        <PageHeader
          title={s.title}
          subtitle={`${s.subject}${practice ? ' · practice' : ''}`}
          onBack={leave}
          right={
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: space(2) }}>
            {canCalc ? (
              <Pressable onPress={() => setCalcOpen(true)} accessibilityRole="button" accessibilityLabel={tr('Calculator')} hitSlop={8} style={({ pressed }) => ({ padding: 6, borderRadius: radius.pill, backgroundColor: c.card, opacity: pressed ? 0.6 : 1 })}>
                <Ionicons name="calculator-outline" size={18} color={c.primary} />
              </Pressable>
            ) : null}
            {left !== null ? (
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, paddingVertical: 4, paddingHorizontal: space(2.5), borderRadius: radius.pill, backgroundColor: low ? c.dangerSoft : c.card }}>
                <Ionicons name="time-outline" size={16} color={low ? c.danger : c.text} />
                <Txt weight="semibold" style={{ color: low ? c.danger : c.text, fontVariant: ['tabular-nums'] }}>
                  {clock(left)}
                </Txt>
              </View>
            ) : null}
            </View>
          }
        />
        <View style={{ height: 6, borderRadius: 3, backgroundColor: c.border, overflow: 'hidden' }}>
          <View style={{ width: `${(answered / Math.max(1, total)) * 100}%`, height: 6, backgroundColor: c.primary }} />
        </View>
      </View>

      <ScrollView style={{ flex: 1 }} contentContainerStyle={{ padding: space(4), gap: space(3) }}>
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <Txt tone="muted" weight="semibold" style={{ flex: 1 }}>
            {tr('Question {{value}} of {{total}}', { value: index + 1, total: total })}
          </Txt>
          {q.year ? <Badge label={String(q.year)} tone="muted" /> : null}
        </View>
        <Txt variant="subtitle">{q.text}</Txt>
        {q.imageUrl ? <Image source={{ uri: q.imageUrl }} resizeMode="contain" style={{ width: '100%', height: 200, borderRadius: radius.md, backgroundColor: c.card }} /> : null}
        {q.options.map((o) => {
          const on = mine === o.key
          const right = result && o.key === result.answer
          const wrong = result && on && !result.correct
          const border = right ? c.success : wrong ? c.danger : on ? c.primary : c.border
          const bg = right ? c.successSoft : wrong ? c.dangerSoft : on ? c.primarySoft : c.card
          return (
            <Pressable key={o.key} onPress={() => void pick(o.key)} accessibilityRole="button" accessibilityState={{ selected: on }} style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'flex-start', gap: space(3), padding: space(3), borderRadius: radius.md, borderWidth: 2, borderColor: border, backgroundColor: bg, opacity: pressed ? 0.85 : 1 })}>
              <View style={{ width: 28, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: on || right ? border : c.appBg }}>
                <Txt weight="semibold" style={{ color: on || right ? c.white : c.text }}>
                  {o.key.toUpperCase()}
                </Txt>
              </View>
              <Txt style={{ flex: 1, paddingTop: 2 }}>{o.text}</Txt>
              {right ? <Ionicons name="checkmark-circle" size={22} color={c.success} /> : wrong ? <Ionicons name="close-circle" size={22} color={c.danger} /> : null}
            </Pressable>
          )
        })}
        {checking ? <Loading /> : null}
        {result ? (
          <Card style={{ gap: space(2), borderColor: result.correct ? c.success : c.danger, borderWidth: 1 }}>
            <Txt weight="semibold" style={{ color: result.correct ? c.success : c.danger }}>
              {result.correct ? 'Correct!' : `Not quite. The answer is ${result.answer.toUpperCase()}.`}
            </Txt>
            {result.solution ? <Markdown text={result.solution} /> : null}
          </Card>
        ) : null}
        {error ? <Notice tone="danger" text={error} /> : null}
      </ScrollView>

      <View style={{ flexDirection: 'row', gap: space(2), padding: space(3), borderTopWidth: 1, borderTopColor: c.border, backgroundColor: c.card }}>
        <Button title="" variant="outline" icon={<Ionicons name="chevron-back" size={20} color={c.primary} style={flipX} />} disabled={index === 0} onPress={() => setIndex(index - 1)} style={{ width: 52 }} />
        <Button title={`${answered}/${total}`} variant="outline" icon={<Ionicons name="grid-outline" size={18} color={c.primary} />} onPress={() => setGrid(true)} style={{ flex: 1 }} />
        {index < total - 1 ? (
          <Button title={tr('Next')} onPress={() => setIndex(index + 1)} style={{ flex: 1 }} />
        ) : (
          <Button title={tr('Submit')} onPress={confirmSubmit} loading={submitting} style={{ flex: 1 }} />
        )}
      </View>

      <Modal visible={grid} transparent animationType="fade" onRequestClose={() => setGrid(false)}>
        <Pressable onPress={() => setGrid(false)} style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.4)', justifyContent: 'flex-end' }}>
          <Pressable style={{ backgroundColor: c.card, borderTopLeftRadius: radius.lg, borderTopRightRadius: radius.lg, padding: space(4), gap: space(3), maxHeight: '70%' }}>
            <Txt variant="subtitle" weight="semibold">
              {tr('Questions')}
            </Txt>
            <ScrollView contentContainerStyle={{ flexDirection: 'row', flexWrap: 'wrap', gap: space(2) }}>
              {s.questions.map((x, i) => {
                const r = checked[x.id]
                const has = !!picked[x.id]
                const bg = r ? (r.correct ? c.success : c.danger) : has ? c.primary : c.appBg
                return (
                  <Pressable
                    key={x.id}
                    onPress={() => {
                      setIndex(i)
                      setGrid(false)
                    }}
                    style={{ width: 44, height: 44, borderRadius: radius.sm, alignItems: 'center', justifyContent: 'center', backgroundColor: bg, borderWidth: i === index ? 2 : 0, borderColor: c.text }}
                  >
                    <Txt weight="semibold" style={{ color: r || has ? c.white : c.text }}>
                      {i + 1}
                    </Txt>
                  </Pressable>
                )
              })}
            </ScrollView>
            <Button title={tr('Submit test')} onPress={() => { setGrid(false); confirmSubmit() }} loading={submitting} />
          </Pressable>
        </Pressable>
      </Modal>
      {/* The calculator sheet keeps its sum when closed and opened again. */}
      <Modal visible={calcOpen} transparent animationType="slide" onRequestClose={() => setCalcOpen(false)}>
        <Pressable onPress={() => setCalcOpen(false)} style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.4)', justifyContent: 'flex-end' }}>
          <Pressable style={{ backgroundColor: c.appBg, borderTopLeftRadius: radius.lg, borderTopRightRadius: radius.lg, padding: space(4), paddingBottom: space(8), gap: space(2) }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
              <Txt variant="subtitle" weight="semibold">
                {tr('Calculator')}
              </Txt>
              <Pressable onPress={() => setCalcOpen(false)} accessibilityRole="button" accessibilityLabel={tr('Close calculator')} hitSlop={10}>
                <Ionicons name="close" size={22} color={c.muted} />
              </Pressable>
            </View>
            <ScientificCalculator compact state={calc} setState={setCalc} />
          </Pressable>
        </Pressable>
      </Modal>
    </Screen>
  )
}

function Review({ s }: { s: FinishedSession }) {
  const c = useColors()
  const percent = s.percent ?? 0
  const tone = percent >= 70 ? c.success : percent >= 50 ? c.warning : c.danger
  return (
    <Screen>
      <PageHeader title={s.title} subtitle={s.subject} onBack={() => (router.canGoBack() ? router.back() : router.replace('/student/practice' as Href))} />
      <Card style={{ alignItems: 'center', gap: space(1) }}>
        {s.score !== null ? (
          <>
            <Txt variant="display" weight="semibold" style={{ color: tone, fontSize: 44, lineHeight: 52 }}>
              {percent}%
            </Txt>
            <Txt weight="semibold">
              {tr('{{score}} of {{total}} correct', { score: s.score, total: s.total })}
            </Txt>
          </>
        ) : (
          <Txt weight="semibold">{tr('Submitted')}</Txt>
        )}
        <Txt variant="small" tone="muted">
          {[`${s.answered} answered`, s.skipped ? `${s.skipped} skipped` : null, s.durationSec ? clock(s.durationSec) : null].filter(Boolean).join(' · ')}
        </Txt>
      </Card>
      {!s.reveal ? <Notice tone="primary" text={tr('Your teacher will release the answers later. Check back then.')} /> : null}
      <Button title={tr('Back to practice')} variant="outline" onPress={() => router.replace('/student/practice' as Href)} />
      {s.reveal ? (
        <>
          <Txt variant="subtitle" weight="semibold" style={{ marginTop: space(2) }}>
            {tr('Review & solutions')}
          </Txt>
          {s.questions.map((q, i) => (
            <ReviewCard key={q.id} n={i + 1} q={q} session={s} />
          ))}
        </>
      ) : null}
    </Screen>
  )
}

function ReviewCard({ n, q, session }: { n: number; q: Question; session: FinishedSession }) {
  const c = useColors()
  const [solution, setSolution] = useState(q.solution ?? null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const status = !q.picked ? 'Skipped' : q.correct ? 'Correct' : 'Wrong'

  const explain = async () => {
    setBusy(true)
    setError(null)
    try {
      setSolution((await explainQuestion(session.id, q.id)).solution)
    } catch (e) {
      setError(errorText(e, "Couldn't get a solution"))
    }
    setBusy(false)
  }

  const askTutor = () => {
    const lines = [`Please explain this ${session.subject} question step by step and show me how to get the right answer.`, '', q.text.trim(), '', ...q.options.map((o) => `${o.key}. ${o.text}`), '', [q.picked ? `I chose ${q.picked}.` : 'I skipped it.', q.answer ? `The answer given is ${q.answer}.` : ''].filter(Boolean).join(' ')]
    router.push({ pathname: '/student/tutor', params: { ask: lines.join('\n'), subject: session.subject } })
  }

  return (
    <Card style={{ gap: space(2) }}>
      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        <Txt tone="muted" weight="semibold" style={{ flex: 1 }}>
          {tr('Question {{n}}', { n: n })}
        </Txt>
        <Badge label={status} tone={status === 'Correct' ? 'success' : status === 'Wrong' ? 'danger' : 'muted'} />
      </View>
      <Txt>{q.text}</Txt>
      {q.imageUrl ? <Image source={{ uri: q.imageUrl }} resizeMode="contain" style={{ width: '100%', height: 180 }} /> : null}
      {q.options.map((o) => {
        const right = o.key === q.answer
        const wrong = o.key === q.picked && !right
        return (
          <View key={o.key} style={{ flexDirection: 'row', gap: space(2), padding: space(2), borderRadius: radius.sm, backgroundColor: right ? c.successSoft : wrong ? c.dangerSoft : 'transparent' }}>
            <Txt weight="semibold">{o.key.toUpperCase()}.</Txt>
            <Txt style={{ flex: 1 }}>{o.text}</Txt>
            {right ? <Ionicons name="checkmark" size={18} color={c.success} /> : wrong ? <Ionicons name="close" size={18} color={c.danger} /> : null}
          </View>
        )
      })}
      {solution ? (
        <View style={{ gap: space(1), borderLeftWidth: 3, borderLeftColor: c.primary, paddingLeft: space(2.5) }}>
          <Markdown text={solution} />
        </View>
      ) : (
        <Button title={tr('Show solution')} variant="ghost" loading={busy} onPress={explain} icon={<Ionicons name="bulb-outline" size={18} color={c.primary} />} />
      )}
      {error ? <Notice tone="danger" text={error} /> : null}
      <Pressable onPress={askTutor} accessibilityRole="button" style={{ flexDirection: 'row', alignItems: 'center', gap: 6, alignSelf: 'flex-start' }}>
        <Ionicons name="sparkles-outline" size={16} color={c.primary} />
        <Txt variant="small" weight="semibold" style={{ color: c.primary }}>
          {tr('Ask the AI tutor')}
        </Txt>
      </Pressable>
    </Card>
  )
}
