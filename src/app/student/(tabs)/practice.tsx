import { useState } from 'react'
import { Modal, Pressable, ScrollView, View } from 'react-native'
import { router } from 'expo-router'
import { Ionicons } from '@expo/vector-icons'
import { useQueryClient } from '@tanstack/react-query'
import { errorText } from '@/core/api'
import { Badge, Button, Card, Empty, Field, Loading, Notice, PageHeader, Screen, Txt, useColors } from '@/core/ui'
import { radius, space } from '@/core/theme'
import { errorReason, examLabel, minutes, startPractice, useHub } from '@/features/student/practice'
import type { Bank, Hub, Mode, StartBody, TeacherQuiz } from '@/features/student/practice'
import { flipX } from '@/core/rtl'

import { tr } from '@/core/i18n'
type Sheet = { kind: 'quiz'; quiz: TeacherQuiz } | { kind: 'past'; bank: Bank } | { kind: 'ai' } | null

/** CBT practice: teacher quizzes, past exam questions and AI quizzes (same as the student website). */
export default function PracticeHub() {
  const c = useColors()
  const hub = useHub()
  const [sheet, setSheet] = useState<Sheet>(null)
  const d = hub.data

  return (
    <Screen refreshing={hub.isRefetching} onRefresh={() => void hub.refetch()}>
      <PageHeader title={tr('CBT practice')} />
      {hub.isLoading ? (
        <Loading />
      ) : hub.error || !d ? (
        <Notice tone="danger" text={errorText(hub.error, "Couldn't load practice")} />
      ) : (
        <>
          <View style={{ flexDirection: 'row', gap: space(2) }}>
            {[
              { k: 'Tests', v: d.stats.sessions },
              { k: 'Accuracy', v: `${d.stats.accuracy}%` },
              { k: 'Best', v: `${d.stats.best}%` },
              { k: 'XP', v: d.stats.xp },
            ].map((s) => (
              <Card key={s.k} style={{ flex: 1, alignItems: 'center', paddingHorizontal: 4 }}>
                <Txt weight="semibold">{s.v}</Txt>
                <Txt variant="small" tone="muted">
                  {s.k}
                </Txt>
              </Card>
            ))}
          </View>

          {d.unfinished.length ? (
            <>
              <Section title={tr('Pick up where you stopped')} />
              {d.unfinished.map((u) => (
                <Card key={u.id} onPress={() => router.push({ pathname: '/student/practice/[id]', params: { id: u.id } })} style={{ flexDirection: 'row', alignItems: 'center', gap: space(3) }}>
                  <Ionicons name="play-circle" size={28} color={c.warning} />
                  <View style={{ flex: 1 }}>
                    <Txt weight="semibold" numberOfLines={1}>
                      {u.title}
                    </Txt>
                    <Txt variant="small" tone="muted">
                      {tr('{{total}} questions', { total: u.total })}
                    </Txt>
                  </View>
                  <Ionicons name="chevron-forward" size={18} color={c.muted} style={flipX} />
                </Card>
              ))}
            </>
          ) : null}

          <Section title={tr('From your teachers')} />
          {!d.quizzes.length ? (
            <Txt tone="muted">{tr('No quizzes from your teachers right now.')}</Txt>
          ) : (
            d.quizzes.map((q) => (
              <Card key={q.id} onPress={q.hasWritten && !q.attempted ? undefined : () => setSheet({ kind: 'quiz', quiz: q })} style={{ gap: space(1.5) }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: space(2) }}>
                  <Txt weight="semibold" style={{ flex: 1 }} numberOfLines={2}>
                    {q.title}
                  </Txt>
                  {q.attempted ? <Badge label={q.bestScore != null ? tr('Best {{bestScore}}%', { bestScore: q.bestScore }) : tr('Done')} tone="success" /> : <Badge label={tr('New')} />}
                </View>
                <Txt variant="small" tone="muted">
                  {[q.subject, q.teacher, `${q.questions} questions`, q.minutes ? `${q.minutes} min` : null].filter(Boolean).join(' · ')}
                </Txt>
                {q.hasWritten && !q.attempted ? <Notice tone="primary" text={tr('This quiz has written answers. Open it on the student website.')} /> : null}
              </Card>
            ))
          )}

          <Section title={tr('Past exam questions')} />
          {d.banks.map((b) => (
            <Card key={b.examBody} onPress={() => setSheet({ kind: 'past', bank: b })} style={{ flexDirection: 'row', alignItems: 'center', gap: space(3) }}>
              <View style={{ width: 44, height: 44, borderRadius: radius.md, backgroundColor: c.primarySoft, alignItems: 'center', justifyContent: 'center' }}>
                <Txt variant="small" weight="semibold" style={{ color: c.primary }}>
                  {examLabel(b.examBody).slice(0, 4)}
                </Txt>
              </View>
              <View style={{ flex: 1 }}>
                <Txt weight="semibold">{b.label}</Txt>
                <Txt variant="small" tone="muted">
                  {tr('{{toLocaleString}} questions · {{length}} subjects', { toLocaleString: b.total.toLocaleString(), length: b.subjects.length })}
                </Txt>
              </View>
              <Ionicons name="chevron-forward" size={18} color={c.muted} style={flipX} />
            </Card>
          ))}

          {d.ai.available ? (
            <>
              <Section title={tr('AI quiz')} />
              <Card onPress={d.ai.blocked || d.ai.remaining <= 0 ? undefined : () => setSheet({ kind: 'ai' })} style={{ flexDirection: 'row', alignItems: 'center', gap: space(3) }}>
                <Ionicons name="sparkles" size={26} color={c.primary} />
                <View style={{ flex: 1 }}>
                  <Txt weight="semibold">{tr('Make a quiz on any topic')}</Txt>
                  <Txt variant="small" tone="muted">
                    {d.ai.blocked || (d.ai.remaining <= 0 ? 'No AI quizzes left today. Try again tomorrow.' : `${d.ai.remaining} of ${d.ai.limit} left today`)}
                  </Txt>
                </View>
                <Ionicons name="chevron-forward" size={18} color={c.muted} style={flipX} />
              </Card>
            </>
          ) : null}

          {d.recent.length ? (
            <>
              <Section title={tr('Recent results')} />
              <Card style={{ gap: space(2.5) }}>
                {d.recent.slice(0, 8).map((r) => (
                  <Pressable key={r.id} onPress={() => router.push({ pathname: '/student/practice/[id]', params: { id: r.id } })} style={{ flexDirection: 'row', alignItems: 'center', gap: space(2) }}>
                    <View style={{ flex: 1 }}>
                      <Txt numberOfLines={1}>{r.title}</Txt>
                      <Txt variant="small" tone="muted">
                        {new Date(r.submittedAt).toLocaleDateString('en-NG', { day: 'numeric', month: 'short' })}
                        {r.mode === 'PRACTICE' ? ' · practice' : ''}
                      </Txt>
                    </View>
                    <Badge label={`${r.percent}%`} tone={r.percent >= 70 ? 'success' : r.percent >= 50 ? 'warning' : 'danger'} />
                  </Pressable>
                ))}
              </Card>
            </>
          ) : null}
          {!d.quizzes.length && !d.banks.length && !d.ai.available ? <Empty title={tr('Nothing to practise yet')} text={tr('Check back soon.')} /> : null}
        </>
      )}

      <Modal visible={!!sheet} animationType="slide" presentationStyle="pageSheet" onRequestClose={() => setSheet(null)}>
        {sheet && d ? <StartSheet sheet={sheet} hub={d} onClose={() => setSheet(null)} /> : null}
      </Modal>
    </Screen>
  )
}

function Section({ title }: { title: string }) {
  return (
    <Txt variant="subtitle" weight="semibold" style={{ marginTop: space(2) }}>
      {title}
    </Txt>
  )
}

function StartSheet({ sheet, hub, onClose }: { sheet: NonNullable<Sheet>; hub: Hub; onClose: () => void }) {
  const qc = useQueryClient()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const go = async (b: StartBody) => {
    setError(null)
    setBusy(true)
    try {
      const s = await startPractice(b)
      qc.setQueryData(['practice', 'session', s.id], s)
      void qc.invalidateQueries({ queryKey: ['practice', 'hub'] })
      onClose()
      router.push({ pathname: '/student/practice/[id]', params: { id: s.id } })
    } catch (e) {
      setError(errorReason(e) === 'PASSCODE' ? errorText(e, 'Check the passcode') : errorText(e, "Couldn't start. Please try again."))
    }
    setBusy(false)
  }

  const title = sheet.kind === 'quiz' ? sheet.quiz.title : sheet.kind === 'past' ? sheet.bank.label : 'AI quiz'
  return (
    <Screen>
      <PageHeader title={title} right={<Button title={tr('Close')} variant="ghost" onPress={onClose} />} />
      {sheet.kind === 'quiz' ? <QuizForm quiz={sheet.quiz} busy={busy} go={go} /> : sheet.kind === 'past' ? <PastForm bank={sheet.bank} busy={busy} go={go} /> : <AiForm hub={hub} busy={busy} go={go} />}
      {error ? <Notice tone="danger" text={error} /> : null}
    </Screen>
  )
}

type FormProps = { busy: boolean; go: (b: StartBody) => Promise<void> }

function QuizForm({ quiz, busy, go }: FormProps & { quiz: TeacherQuiz }) {
  const replayPractice = quiz.attempted && quiz.resultsReleased
  const [mode, setMode] = useState<Mode>(replayPractice ? 'PRACTICE' : 'EXAM')
  const [passcode, setPasscode] = useState('')
  return (
    <>
      <Txt tone="muted">
        {tr('{{subject}} · set by {{teacher}} · {{questions}} questions{{value}}', { subject: quiz.subject, teacher: quiz.teacher, questions: quiz.questions, value: quiz.minutes ? tr('· {{minutes}} min', { minutes: quiz.minutes }) : '' })}
      </Txt>
      {quiz.description ? <Txt>{quiz.description}</Txt> : null}
      {!quiz.attempted ? (
        <Notice tone="warning" text={tr('This first try is the one your teacher sees. It\'s timed, and the AI Tutor pauses until you finish. After that you can replay it as much as you like.')} />
      ) : !quiz.resultsReleased ? (
        <Txt tone="muted">{tr('Replays are timed. Answers show once your teacher releases the results.')}</Txt>
      ) : (
        <ModePicker value={mode} onChange={setMode} seconds={quiz.minutes ? quiz.minutes * 60 : quiz.questions * 60} />
      )}
      {quiz.needsPasscode ? <Field label={tr('Passcode')} value={passcode} onChangeText={setPasscode} placeholder={tr('From your teacher')} autoCapitalize="none" /> : null}
      <Button title={quiz.attempted ? tr('Replay quiz') : tr('Start quiz')} loading={busy} disabled={quiz.needsPasscode && !passcode.trim()} onPress={() => void go({ kind: 'QUIZ', examId: quiz.id, passcode: passcode.trim() || undefined, mode })} />
    </>
  )
}

function PastForm({ bank, busy, go }: FormProps & { bank: Bank }) {
  const [subject, setSubject] = useState(bank.subjects[0]?.subject ?? '')
  const [year, setYear] = useState<number | 'Any'>('Any')
  const [count, setCount] = useState(20)
  const [mode, setMode] = useState<Mode>('EXAM')
  const s = bank.subjects.find((x) => x.subject === subject)
  const max = s ? Math.min(60, s.count) : 0
  const steps = [5, 10, 20, 40, 60].filter((n) => n <= max)
  const counts = steps.length ? steps : [Math.max(1, max)]
  const n = counts.includes(count) ? count : counts[counts.length - 1]
  return (
    <>
      <Label text={tr('Subject')} />
      <Chips
        options={bank.subjects.map((x) => x.subject)}
        value={subject}
        onChange={(v) => {
          setSubject(v)
          setYear('Any')
        }}
        wrap
      />
      {s?.years.length ? (
        <>
          <Label text={tr('Year')} />
          <Chips options={['Any' as const, ...[...s.years].sort((a, b) => b - a)]} value={year} onChange={setYear} />
        </>
      ) : null}
      <Label text={tr('Questions')} />
      <Chips options={counts} value={n} onChange={setCount} />
      <ModePicker value={mode} onChange={setMode} seconds={bank.secondsPerQuestion * n} />
      <Button title={tr('Start')} loading={busy} disabled={!s} onPress={() => void go({ kind: 'PAST', examBody: bank.examBody, subject, year: year === 'Any' ? undefined : year, count: n, mode })} />
    </>
  )
}

function AiForm({ hub, busy, go }: FormProps & { hub: Hub }) {
  const [subject, setSubject] = useState(hub.ai.subjects[0] ?? '')
  const [topic, setTopic] = useState('')
  const [difficulty, setDifficulty] = useState<'easy' | 'medium' | 'hard'>('medium')
  const counts = [5, 10, 15, 20].filter((x) => x <= hub.ai.maxQuestions)
  const [count, setCount] = useState(counts.includes(10) ? 10 : (counts[0] ?? 5))
  const [mode, setMode] = useState<Mode>('PRACTICE')
  return (
    <>
      <Txt tone="muted">
        {tr('{{remaining}} of {{limit}} AI quizzes left today · {{classLevel}}', { remaining: hub.ai.remaining, limit: hub.ai.limit, classLevel: hub.ai.classLevel })}
      </Txt>
      <Label text={tr('Subject')} />
      <Chips options={hub.ai.subjects} value={subject} onChange={setSubject} wrap />
      <Field label={tr('Topic (optional)')} value={topic} onChangeText={setTopic} placeholder={tr('e.g. Quadratic equations, Photosynthesis')} maxLength={200} />
      <Label text={tr('Difficulty')} />
      <Chips options={['easy', 'medium', 'hard'] as const} value={difficulty} onChange={setDifficulty} />
      <Label text={tr('Questions')} />
      <Chips options={counts} value={count} onChange={setCount} />
      <ModePicker value={mode} onChange={setMode} seconds={60 * count} />
      <Button title={tr('Make my quiz')} loading={busy} disabled={!subject} onPress={() => void go({ kind: 'AI', subject, topic: topic.trim() || undefined, difficulty, count, mode })} />
      {busy ? <Txt variant="small" tone="muted" style={{ textAlign: 'center' }}>{tr('Writing your questions… this can take a few seconds.')}</Txt> : null}
    </>
  )
}

function Label({ text }: { text: string }) {
  return (
    <Txt variant="small" tone="muted" weight="semibold">
      {text.toUpperCase()}
    </Txt>
  )
}

function Chips<T extends string | number>({ options, value, onChange, wrap }: { options: readonly T[]; value: T; onChange: (v: T) => void; wrap?: boolean }) {
  const c = useColors()
  const items = options.map((o) => {
    const on = o === value
    return (
      <Pressable key={String(o)} onPress={() => onChange(o)} accessibilityRole="button" accessibilityState={{ selected: on }} style={{ paddingVertical: space(1.5), paddingHorizontal: space(3), borderRadius: radius.pill, borderWidth: 1.5, borderColor: on ? c.primary : c.border, backgroundColor: on ? c.primarySoft : c.card }}>
        <Txt variant="small" weight={on ? 'semibold' : undefined} style={{ color: on ? c.primary : c.text, textTransform: 'capitalize' }}>
          {String(o)}
        </Txt>
      </Pressable>
    )
  })
  return wrap ? (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space(2) }}>{items}</View>
  ) : (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: space(2) }}>
      {items}
    </ScrollView>
  )
}

function ModePicker({ value, onChange, seconds }: { value: Mode; onChange: (m: Mode) => void; seconds: number }) {
  const c = useColors()
  const modes: { m: Mode; icon: keyof typeof Ionicons.glyphMap; title: string; text: string }[] = [
    { m: 'EXAM', icon: 'timer-outline', title: 'Exam mode', text: `Timed (${minutes(seconds)}). Score and solutions at the end.` },
    { m: 'PRACTICE', icon: 'flash-outline', title: 'Practice mode', text: 'No timer. Each answer is checked right away, with the solution.' },
  ]
  return (
    <View style={{ gap: space(2) }}>
      <Label text={tr('Mode')} />
      {modes.map((o) => {
        const on = o.m === value
        return (
          <Pressable key={o.m} onPress={() => onChange(o.m)} accessibilityRole="button" accessibilityState={{ selected: on }} style={{ flexDirection: 'row', alignItems: 'center', gap: space(3), padding: space(3), borderRadius: radius.md, borderWidth: 2, borderColor: on ? c.primary : c.border, backgroundColor: on ? c.primarySoft : c.card }}>
            <Ionicons name={o.icon} size={22} color={on ? c.primary : c.muted} />
            <View style={{ flex: 1 }}>
              <Txt weight="semibold">{o.title}</Txt>
              <Txt variant="small" tone="muted">
                {o.text}
              </Txt>
            </View>
          </Pressable>
        )
      })}
    </View>
  )
}
