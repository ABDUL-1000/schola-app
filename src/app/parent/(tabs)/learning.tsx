import { useEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { AppState, Pressable, View } from 'react-native'
import { router, useLocalSearchParams } from 'expo-router'
import { Ionicons } from '@expo/vector-icons'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import * as WebBrowser from 'expo-web-browser'
import { errorText } from '@/core/api'
import { PARENT_WEB_URL } from '@/core/config'
import { Badge, Button, Card, Empty, Loading, Notice, Screen, Txt, useColors } from '@/core/ui'
import { radius, space } from '@/core/theme'
import { KidAvatar } from '@/kids/people'
import { skillLabel } from '@/kids/engine'
import { checkPayment, payPlan, quotePlan, usePlans, useReport } from '@/kids/api'
import type { LearnReport, PaymentCheck, PlanPeriod, PlanTrack, PlansOverview } from '@/kids/api'

import { tr } from '@/core/i18n'
/**
 * Schola Learn for grown-ups: each child's progress and the plans that open every lesson.
 * Paying opens Paystack in the phone's browser; Paystack returns to the parent website's
 * /paid page, which hands the reference back to the app (schola://parent/learning?reference=).
 */

const naira = (n: number) => `₦${n.toLocaleString('en-NG')}`
const day = (iso: string) => new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })
const TRACK: Record<PlanTrack, string> = { KIDS: 'Kids lessons', STUDENT: 'JSS – SS lessons' }

export default function ParentLearning() {
  const c = useColors()
  const qc = useQueryClient()
  const params = useLocalSearchParams<{ learner?: string; buy?: string; reference?: string }>()
  const plans = usePlans()
  const [picked, setPicked] = useState<string | null>(params.learner ?? null)
  const [result, setResult] = useState<PaymentCheck | null>(null)
  const [tab, setTab] = useState<'progress' | 'plans'>(params.buy ? 'plans' : 'progress')
  const checked = useRef<string | null>(null)
  // The payment we're waiting on (checked again when the app comes back to the front).
  const waiting = useRef<string | null>(null)

  const confirm = async (reference: string) => {
    try {
      const r = await checkPayment(reference)
      setResult(r)
      if (r.status !== 'PENDING') waiting.current = null
    } catch (e) {
      setResult({ status: 'FAILED', message: errorText(e, "Couldn't check the payment") })
    }
    void qc.invalidateQueries({ queryKey: ['learn'] })
  }

  // Opened from the /paid page's link.
  useEffect(() => {
    const ref = params.reference
    if (!ref || checked.current === ref) return
    checked.current = ref
    void confirm(ref)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params.reference])

  useEffect(() => {
    const sub = AppState.addEventListener('change', (s) => {
      if (s === 'active' && waiting.current) void confirm(waiting.current)
    })
    return () => sub.remove()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const startPayment = async (reference: string, url: string) => {
    waiting.current = reference
    setResult({ status: 'PENDING', message: 'Finish paying in the browser, then come back here.' })
    await WebBrowser.openAuthSessionAsync(url, 'schola://parent/learning')
    await confirm(reference)
  }

  const learners = plans.data?.learners ?? []
  const current = learners.find((l) => l.id === picked) ?? learners[0]

  return (
    <Screen refreshing={plans.isRefetching} onRefresh={() => void qc.invalidateQueries({ queryKey: ['learn'] })}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: space(2) }}>
        <Txt variant="display" weight="semibold" style={{ flex: 1 }}>
          {tr('Learning')}
        </Txt>
        <Button title={tr('Learn & play')} variant="outline" icon={<Ionicons name="sparkles" size={16} color={c.text} />} onPress={() => router.push('/kids')} />
      </View>

      {result ? <Notice tone={result.status === 'SUCCESSFUL' ? 'success' : result.status === 'PENDING' ? 'primary' : 'danger'} text={result.message} /> : null}

      <View style={{ flexDirection: 'row', backgroundColor: c.border, borderRadius: radius.md, padding: 3 }}>
        {(['progress', 'plans'] as const).map((t) => (
          <Pressable key={t} onPress={() => setTab(t)} accessibilityRole="tab" accessibilityState={{ selected: tab === t }} style={{ flex: 1, paddingVertical: space(2), borderRadius: radius.sm, alignItems: 'center', backgroundColor: tab === t ? c.card : 'transparent' }}>
            <Txt weight="semibold" tone={tab === t ? 'default' : 'muted'}>
              {t === 'progress' ? 'Progress' : 'Plans'}
            </Txt>
          </Pressable>
        ))}
      </View>

      {plans.isLoading ? (
        <Loading />
      ) : plans.error || !plans.data ? (
        <Notice tone="danger" text={errorText(plans.error, "Couldn't load Schola Learn")} />
      ) : tab === 'progress' ? (
        !learners.length ? (
          <Empty icon={<Ionicons name="sparkles-outline" size={36} color={c.muted} />} title={tr('No children in Learn & play yet')} text={tr('Open Learn & play and add a child (or pick your school child) to start.')} />
        ) : (
          <>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space(2) }}>
              {learners.map((l) => {
                const on = l.id === current?.id
                return (
                  <Pressable key={l.id} onPress={() => setPicked(l.id)} accessibilityRole="button" accessibilityState={{ selected: on }} style={{ flexDirection: 'row', alignItems: 'center', gap: space(2), backgroundColor: c.card, borderRadius: radius.pill, paddingVertical: 4, paddingLeft: 4, paddingRight: space(4), borderWidth: 2, borderColor: on ? c.primary : c.border }}>
                    <KidAvatar avatar={l.avatar} name={l.name} size={30} />
                    <Txt weight="semibold">{l.name}</Txt>
                  </Pressable>
                )
              })}
            </View>
            {current ? <Report key={current.id} learnerId={current.id} onBuy={() => setTab('plans')} /> : null}
          </>
        )
      ) : (
        <Plans data={plans.data} initialTrack={params.buy === 'STUDENT' ? 'STUDENT' : params.buy === 'KIDS' ? 'KIDS' : undefined} initialLearner={params.learner} onPay={startPayment} />
      )}
    </Screen>
  )
}

// ── One child's report ─────────────────────────────────────
function Report({ learnerId, onBuy }: { learnerId: string; onBuy: () => void }) {
  const c = useColors()
  const r = useReport(learnerId)
  if (r.isLoading) return <Loading />
  if (r.error || !r.data) return <Notice tone="danger" text={errorText(r.error, "Couldn't load this report")} />
  const d: LearnReport = r.data
  const open = d.plan.KIDS ?? d.plan.STUDENT

  return (
    <>
      <Card style={{ backgroundColor: open ? c.successSoft : c.card }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: space(2) }}>
          <Ionicons name={open ? 'lock-open' : 'lock-closed'} size={20} color={open ? c.success : c.muted} />
          <View style={{ flex: 1 }}>
            {(['KIDS', 'STUDENT'] as const).map((t) => {
              const until = d.plan[t]
              return until ? (
                <Txt key={t}>
                  <Txt weight="semibold">{TRACK[t]}:</Txt>{' '}{tr('open until {{value}}', { value: day(until) })}
                </Txt>
              ) : null
            })}
            {!open ? <Txt>{tr('{{name}} is on the free lessons. A plan opens every lesson.', { name: d.learner.name })}</Txt> : null}
          </View>
        </View>
        <Button title={open ? tr('Add more time') : tr('Get a plan')} variant={open ? 'outline' : 'primary'} onPress={onBuy} />
      </Card>

      <Card>
        <Txt variant="title">{tr('This week')}</Txt>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space(2) }}>
          <Tile icon="trophy" label={tr('Lessons played')} value={d.week.lessonsPlayed} hint={d.week.newLessonsCompleted ? tr('{{newLessonsCompleted}} new', { newLessonsCompleted: d.week.newLessonsCompleted }) : undefined} />
          <Tile icon="time" label={tr('Minutes')} value={d.week.minutes} />
          <Tile icon="star" label={tr('Stars earned')} value={d.week.starsEarned} />
          <Tile icon="calendar" label={tr('Days active')} value={`${d.week.daysActive} / 7`} />
        </View>
        <Txt tone="muted" variant="small">
          {tr('{{streak}} day{{value}} in a row · {{stars}} stars in all · {{lessons}} lessons finished · {{stickers}} of {{allStickers}} stickers', { streak: d.totals.streak, value: d.totals.streak === 1 ? '' : 's', stars: d.totals.stars, lessons: d.totals.lessons, stickers: d.totals.stickers, allStickers: d.totals.allStickers })}
        </Txt>
      </Card>

      <Card>
        <Txt variant="title">{tr('Progress')}</Txt>
        {!d.courses.length ? (
          <Txt tone="muted">{tr('No lessons finished yet.')}</Txt>
        ) : (
          d.courses.map((co) => (
            <View key={co.id} style={{ gap: 4 }}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: space(2) }}>
                <Txt weight="semibold" style={{ flex: 1 }} numberOfLines={1}>
                  {co.title}
                </Txt>
                <Txt tone="muted" variant="small">
                  {tr('{{completed}} of {{total}} · {{stars}}★', { completed: co.completed, total: co.total, stars: co.stars })}
                </Txt>
              </View>
              <View style={{ height: 8, borderRadius: 4, backgroundColor: c.border, overflow: 'hidden' }}>
                <View style={{ height: 8, borderRadius: 4, backgroundColor: c.primary, width: `${co.total ? Math.round((co.completed / co.total) * 100) : 0}%` }} />
              </View>
            </View>
          ))
        )}
      </Card>

      <Card>
        <Txt variant="title">{tr('Needs more practice')}</Txt>
        {!d.needsPractice.length ? (
          <Txt tone="muted">{tr('Nothing right now. Great work!')}</Txt>
        ) : (
          <>
            <Txt tone="muted" variant="small">
              {"Lessons bring these back until they're right 3 times in a row. Practising together helps too."}
            </Txt>
            {d.needsPractice.map((w) => (
              <View key={w.skill} style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: space(2) }}>
                <Txt style={{ flex: 1 }}>{skillLabel(w.skill)}</Txt>
                <Badge tone="warning" label={tr('missed {{misses}}×', { misses: w.misses })} />
              </View>
            ))}
          </>
        )}
      </Card>

      {d.week.recent.length ? (
        <Card>
          <Txt variant="title">{tr('Recent lessons')}</Txt>
          {d.week.recent.map((a, i) => (
            <View key={i} style={{ flexDirection: 'row', justifyContent: 'space-between', gap: space(2) }}>
              <Txt style={{ flex: 1 }} numberOfLines={1}>
                {a.title}
              </Txt>
              <Txt tone="muted" variant="small">
                {'★'.repeat(a.stars) || '–'} · {new Date(a.at).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric' })}
              </Txt>
            </View>
          ))}
        </Card>
      ) : null}
    </>
  )
}

function Tile({ icon, label, value, hint }: { icon: keyof typeof Ionicons.glyphMap; label: string; value: ReactNode; hint?: string }) {
  const c = useColors()
  return (
    <View style={{ flexGrow: 1, flexBasis: '45%', backgroundColor: c.appBg, borderRadius: radius.md, padding: space(3), gap: 2 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
        <Ionicons name={icon} size={14} color={c.muted} />
        <Txt tone="muted" variant="small">
          {label}
        </Txt>
      </View>
      <Txt variant="display" weight="semibold">
        {value}
      </Txt>
      {hint ? (
        <Txt tone="success" variant="small">
          {hint}
        </Txt>
      ) : null}
    </View>
  )
}

// ── Plans ──────────────────────────────────────────────────
function Plans({ data, initialTrack, initialLearner, onPay }: { data: PlansOverview; initialTrack?: PlanTrack; initialLearner?: string; onPay: (reference: string, url: string) => Promise<void> }) {
  const c = useColors()
  const qc = useQueryClient()
  const tracks = (['KIDS', 'STUDENT'] as const).filter((t) => data.prices[t].onSale)
  const [track, setTrack] = useState<PlanTrack>(initialTrack && tracks.includes(initialTrack) ? initialTrack : (tracks[0] ?? 'KIDS'))
  const [period, setPeriod] = useState<PlanPeriod>('TERM')
  const [chosen, setChosen] = useState<string[]>(initialLearner ? [initialLearner] : [])
  const [paying, setPaying] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const eligible = data.learners.filter((l) => track === 'KIDS' || l.fromSchool)
  const ids = chosen.filter((id) => eligible.some((l) => l.id === id))

  const quote = useQuery({ queryKey: ['learn', 'quote', track, period, ids], enabled: ids.length > 0, queryFn: () => quotePlan({ track, period, learnerIds: ids }) })

  const pay = async () => {
    setPaying(true)
    setError(null)
    try {
      const r = await payPlan({ track, period, learnerIds: ids, callbackUrl: `${PARENT_WEB_URL}/paid` })
      if (r.reference && r.authorizationUrl) await onPay(r.reference, r.authorizationUrl)
      else void qc.invalidateQueries({ queryKey: ['learn'] })
    } catch (e) {
      setError(errorText(e, "Couldn't start the payment"))
    }
    setPaying(false)
  }

  const p = data.prices
  return (
    <>
      <Card>
        <Txt tone="muted">
          {tr('Free for everyone: the first {{kidsLessonsPerWorld}} lessons of every world and {{kidsStorybooks}} storybooks. A plan opens everything.{{value}}', { kidsLessonsPerWorld: data.free.kidsLessonsPerWorld, kidsStorybooks: data.free.kidsStorybooks, value: p.familyDiscountPercent > 0 ? tr('{{familyDiscountPercent}}% off every child after the first.', { familyDiscountPercent: p.familyDiscountPercent }) : '' })}
        </Txt>
      </Card>

      {!tracks.length ? (
        <Notice tone="primary" text={tr('Plans aren\'t on sale right now. Enjoy the free lessons!')} />
      ) : !data.learners.length ? (
        <Notice tone="primary" text={tr('Add a child in Learn & play first, then come back to get a plan.')} />
      ) : (
        <>
          {tracks.length > 1 ? <Choice value={track} onChange={setTrack} options={tracks.map((t) => ({ value: t, label: TRACK[t], hint: t === 'KIDS' ? 'Nursery & primary' : 'School children, in their student app' }))} /> : null}
          <Choice
            value={period}
            onChange={setPeriod}
            options={[
              { value: 'MONTH', label: `${naira(p[track].MONTH)} a month`, hint: `per child · ${p.days.MONTH} days` },
              { value: 'TERM', label: `${naira(p[track].TERM)} a term`, hint: `per child · ${p.days.TERM} days` },
            ]}
          />

          <Txt weight="semibold">{tr('Which children?')}</Txt>
          {!eligible.length ? (
            <Txt tone="muted">{tr('JSS–SS plans are for children linked from their school.')}</Txt>
          ) : (
            eligible.map((l) => {
              const on = ids.includes(l.id)
              const until = l.until[track]
              return (
                <Pressable key={l.id} onPress={() => setChosen(on ? ids.filter((x) => x !== l.id) : [...ids, l.id])} accessibilityRole="checkbox" accessibilityState={{ checked: on }} style={{ flexDirection: 'row', alignItems: 'center', gap: space(3), backgroundColor: on ? c.primarySoft : c.card, borderRadius: radius.md, padding: space(3), borderWidth: 2, borderColor: on ? c.primary : c.border }}>
                  <Ionicons name={on ? 'checkbox' : 'square-outline'} size={24} color={on ? c.primary : c.muted} />
                  <KidAvatar avatar={l.avatar} name={l.name} size={36} />
                  <View style={{ flex: 1 }}>
                    <Txt weight="semibold">{l.name}</Txt>
                    <Txt tone="muted" variant="small">
                      {until ? `Open until ${day(until)} (new time is added after)` : 'Free lessons only'}
                    </Txt>
                  </View>
                </Pressable>
              )
            })
          )}

          {ids.length ? (
            <Card>
              {quote.isLoading ? (
                <Loading />
              ) : quote.error || !quote.data ? (
                <Notice tone="danger" text={errorText(quote.error, "Couldn't work out the price")} />
              ) : (
                <>
                  {quote.data.items.map((i) => (
                    <View key={i.learnerId} style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                      <Txt>{i.name}</Txt>
                      <Txt>
                        {i.price < p[track][period] ? <Txt tone="success" variant="small">{tr('family discount')}{' '}</Txt> : null}
                        {naira(i.price)}
                      </Txt>
                    </View>
                  ))}
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', borderTopWidth: 1, borderTopColor: c.border, paddingTop: space(2) }}>
                    <Txt tone="muted">{tr('Total')}</Txt>
                    <Txt variant="display" weight="bold">
                      {naira(quote.data.total)}
                    </Txt>
                  </View>
                  {error ? <Notice tone="danger" text={error} /> : null}
                  <Button title={quote.data.total > 0 ? tr('Pay with Paystack') : tr('Open the lessons')} loading={paying} onPress={() => void pay()} />
                  <Txt tone="muted" variant="small">
                    {tr('One payment, no automatic renewals.')}
                  </Txt>
                </>
              )}
            </Card>
          ) : null}
        </>
      )}

      {data.history.length ? (
        <Card>
          <Txt variant="title">{tr('Payments')}</Txt>
          {data.history.map((h) => (
            <View key={h.reference} style={{ flexDirection: 'row', alignItems: 'center', gap: space(2) }}>
              <View style={{ flex: 1 }}>
                <Txt weight="semibold">
                  {TRACK[h.track]} · {h.period === 'MONTH' ? 'monthly' : 'per term'}
                </Txt>
                <Txt tone="muted" variant="small" numberOfLines={1}>
                  {h.children.join(', ')} · {day(h.date)}
                </Txt>
              </View>
              <Txt weight="semibold">{naira(h.amount)}</Txt>
              <Badge tone={h.status === 'SUCCESSFUL' ? 'success' : h.status === 'PENDING' ? 'warning' : 'muted'} label={h.status === 'SUCCESSFUL' ? tr('Paid') : h.status === 'PENDING' ? tr('Not finished') : tr('Not paid')} />
            </View>
          ))}
        </Card>
      ) : null}
    </>
  )
}

function Choice<T extends string>({ value, onChange, options }: { value: T; onChange: (v: T) => void; options: { value: T; label: string; hint?: string }[] }) {
  const c = useColors()
  return (
    <View style={{ flexDirection: 'row', gap: space(2) }}>
      {options.map((o) => {
        const on = value === o.value
        return (
          <Pressable key={o.value} onPress={() => onChange(o.value)} accessibilityRole="radio" accessibilityState={{ selected: on }} style={{ flex: 1, backgroundColor: on ? c.primarySoft : c.card, borderRadius: radius.md, padding: space(3), borderWidth: 2, borderColor: on ? c.primary : c.border, gap: 2 }}>
            <Txt weight="semibold">{o.label}</Txt>
            {o.hint ? (
              <Txt tone="muted" variant="small">
                {o.hint}
              </Txt>
            ) : null}
          </Pressable>
        )
      })}
    </View>
  )
}
