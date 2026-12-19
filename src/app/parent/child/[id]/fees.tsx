import { useEffect, useRef, useState } from 'react'
import { AppState, View } from 'react-native'
import { router, useLocalSearchParams } from 'expo-router'
import * as WebBrowser from 'expo-web-browser'
import { Ionicons } from '@expo/vector-icons'
import { useQueryClient } from '@tanstack/react-query'
import { errorText } from '@/core/api'
import { PARENT_WEB_URL } from '@/core/config'
import { Badge, Button, Card, Empty, Field, Loading, Notice, PageHeader, Screen, Txt, naira, useColors } from '@/core/ui'
import { space } from '@/core/theme'
import { payFee, quoteFee, useBills, verifyFee } from '@/features/school/api'
import type { Bill, FeeQuote } from '@/features/school/api'

import { tr } from '@/core/i18n'
type Check = { status: 'SUCCESSFUL' | 'PENDING' | 'FAILED'; message: string }

/**
 * A child's school fees: bills, paying online (Paystack in the browser, then back to the
 * app through the parent website's /paid page), and receipts.
 */
export default function FeesScreen() {
  const c = useColors()
  const qc = useQueryClient()
  const { id, name, reference } = useLocalSearchParams<{ id: string; name?: string; reference?: string }>()
  const bills = useBills(id)
  const [result, setResult] = useState<Check | null>(null)
  const checked = useRef<string | null>(null)
  const waiting = useRef<string | null>(null)

  const confirm = async (ref: string) => {
    try {
      const r = await verifyFee(id, ref)
      setResult(r)
      if (r.status !== 'PENDING') waiting.current = null
    } catch (e) {
      setResult({ status: 'FAILED', message: errorText(e, "Couldn't check the payment") })
    }
    void qc.invalidateQueries({ queryKey: ['school', id, 'bills'] })
    void qc.invalidateQueries({ queryKey: ['guardian', 'children'] })
  }

  // Opened from the /paid page's link.
  useEffect(() => {
    if (!reference || checked.current === reference) return
    checked.current = reference
    void confirm(reference)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reference])

  useEffect(() => {
    const sub = AppState.addEventListener('change', (s) => {
      if (s === 'active' && waiting.current) void confirm(waiting.current)
    })
    return () => sub.remove()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const pay = async (bill: Bill, amount: number) => {
    const r = await payFee(id, bill.id, amount, `${PARENT_WEB_URL}/paid?to=fees&child=${id}`)
    waiting.current = r.reference
    setResult({ status: 'PENDING', message: 'Finish paying in the browser, then come back here.' })
    await WebBrowser.openAuthSessionAsync(r.authorizationUrl, `schola://parent/child/${id}/fees`)
    await confirm(r.reference)
  }

  const list = bills.data ?? []
  const owed = list.reduce((t, b) => t + Number(b.outstandingBalance || 0), 0)
  const payments = list.flatMap((b) => b.recentPayments.map((p) => ({ ...p, bill: b.title }))).sort((a, b) => +new Date(b.paymentDate) - +new Date(a.paymentDate))

  return (
    <Screen refreshing={bills.isRefetching} onRefresh={() => void bills.refetch()}>
      <PageHeader title={tr('School fees')} subtitle={name} onBack={() => (router.canGoBack() ? router.back() : router.replace('/parent'))} />
      {result ? <Notice tone={result.status === 'SUCCESSFUL' ? 'success' : result.status === 'PENDING' ? 'primary' : 'danger'} text={result.message} /> : null}

      {bills.isLoading ? (
        <Loading />
      ) : bills.error ? (
        <Notice tone="danger" text={errorText(bills.error, "Couldn't load the bills")} />
      ) : !list.length ? (
        <Empty icon={<Ionicons name="wallet-outline" size={36} color={c.muted} />} title={tr('No bills yet')} text={tr('School fee bills show here once the school sends them.')} />
      ) : (
        <>
          <Card style={{ gap: 2 }}>
            <Txt tone="muted">{tr('Still to pay')}</Txt>
            <Txt variant="display" weight="semibold" style={{ color: owed > 0 ? c.warning : c.success }}>
              {naira(owed)}
            </Txt>
          </Card>
          {list.map((b) => (
            <BillCard key={b.id} child={id} bill={b} onPay={pay} />
          ))}
        </>
      )}

      {payments.length ? (
        <>
          <Txt variant="subtitle" weight="semibold" style={{ marginTop: space(2) }}>
            {tr('Payments')}
          </Txt>
          <Card style={{ gap: space(2.5) }}>
            {payments.map((p) => (
              <View key={p.id} style={{ flexDirection: 'row', alignItems: 'center', gap: space(2) }}>
                <View style={{ flex: 1, gap: 2 }}>
                  <Txt weight="semibold">{naira(p.amount)}</Txt>
                  <Txt variant="small" tone="muted" numberOfLines={1}>
                    {[p.bill, new Date(p.paymentDate).toLocaleDateString('en-NG', { day: 'numeric', month: 'short', year: 'numeric' }), p.receiptNumber].filter(Boolean).join(' · ')}
                  </Txt>
                </View>
                <Badge label={p.status === 'SUCCESSFUL' || p.status === 'COMPLETED' ? tr('Paid') : p.status.toLowerCase()} tone={p.status === 'SUCCESSFUL' || p.status === 'COMPLETED' ? 'success' : p.status === 'PENDING' ? 'warning' : 'muted'} />
              </View>
            ))}
          </Card>
        </>
      ) : null}
    </Screen>
  )
}

function BillCard({ child, bill, onPay }: { child: string; bill: Bill; onPay: (bill: Bill, amount: number) => Promise<void> }) {
  const c = useColors()
  const balance = Number(bill.outstandingBalance || 0)
  const [open, setOpen] = useState(false)
  const [amount, setAmount] = useState(String(balance))
  const [quote, setQuote] = useState<FeeQuote | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const value = Number(amount.replace(/[^\d.]/g, ''))
  const valid = value > 0 && value <= balance

  // Charges for the amount typed (after a short pause).
  useEffect(() => {
    if (!open || !valid) return
    let live = true
    const t = setTimeout(() => {
      quoteFee(child, bill.id, value)
        .then((q) => live && setQuote(q))
        .catch(() => live && setQuote(null))
    }, 400)
    return () => {
      live = false
      clearTimeout(t)
    }
  }, [open, valid, value, child, bill.id])

  const go = async () => {
    setError(null)
    setBusy(true)
    try {
      await onPay(bill, value)
      setOpen(false)
    } catch (e) {
      setError(errorText(e, "Couldn't start the payment"))
    }
    setBusy(false)
  }

  return (
    <Card style={{ gap: space(2) }}>
      <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: space(2) }}>
        <View style={{ flex: 1, gap: 2 }}>
          <Txt weight="semibold">{bill.title}</Txt>
          {bill.dueDate ? (
            <Txt variant="small" tone={bill.isOverdue ? 'danger' : 'muted'}>
              {bill.isOverdue ? `Overdue by ${bill.daysOverdue} day${bill.daysOverdue === 1 ? '' : 's'}` : `Due ${new Date(bill.dueDate).toLocaleDateString('en-NG', { day: 'numeric', month: 'short', year: 'numeric' })}`}
            </Txt>
          ) : null}
        </View>
        <Badge label={balance <= 0 ? tr('Paid') : bill.totalPaid > 0 ? tr('Part paid') : tr('Unpaid')} tone={balance <= 0 ? 'success' : bill.isOverdue ? 'danger' : 'warning'} />
      </View>

      {bill.items?.length ? (
        <View style={{ gap: 4 }}>
          {bill.items.map((it, i) => (
            <View key={i} style={{ flexDirection: 'row' }}>
              <Txt variant="small" tone="muted" style={{ flex: 1 }}>
                {it.name || it.title || 'Item'}
              </Txt>
              <Txt variant="small">{naira(it.amount)}</Txt>
            </View>
          ))}
        </View>
      ) : null}

      <View style={{ flexDirection: 'row', gap: space(3), borderTopWidth: 1, borderTopColor: c.border, paddingTop: space(2) }}>
        <Amount label={tr('Billed')} value={bill.totalBilled} />
        <Amount label={tr('Paid')} value={bill.totalPaid} />
        <Amount label={tr('Balance')} value={balance} strong />
      </View>
      {bill.warningNotice ? <Notice tone="warning" text={bill.warningNotice} /> : null}

      {balance > 0 && !open ? <Button title={tr('Pay {{value}}', { value: naira(balance) })} icon={<Ionicons name="card-outline" size={18} color={c.white} />} onPress={() => setOpen(true)} /> : null}
      {open ? (
        <View style={{ gap: space(2) }}>
          <Field label={tr('Amount to pay (₦)')} value={amount} onChangeText={setAmount} keyboardType="decimal-pad" error={amount && !valid ? `Enter up to ${naira(balance)}` : undefined} />
          {valid && quote ? (
            <View style={{ gap: 4 }}>
              {quote.charges > 0 ? (
                <View style={{ flexDirection: 'row' }}>
                  <Txt variant="small" tone="muted" style={{ flex: 1 }}>
                    {quote.chargeBearer === 'SCHOOL' ? 'Charges (paid by the school)' : 'Payment charges'}
                  </Txt>
                  <Txt variant="small">{naira(quote.charges)}</Txt>
                </View>
              ) : null}
              <View style={{ flexDirection: 'row' }}>
                <Txt weight="semibold" style={{ flex: 1 }}>
                  {tr('You pay')}
                </Txt>
                <Txt weight="semibold">{naira(quote.total)}</Txt>
              </View>
            </View>
          ) : null}
          {error ? <Notice tone="danger" text={error} /> : null}
          <View style={{ flexDirection: 'row', gap: space(2) }}>
            <Button title={tr('Cancel')} variant="outline" onPress={() => setOpen(false)} style={{ flex: 1 }} />
            <Button title={tr('Pay now')} onPress={go} loading={busy} disabled={!valid} style={{ flex: 2 }} />
          </View>
          <Txt variant="small" tone="muted" style={{ textAlign: 'center' }}>
            {tr('Secured by Paystack. You\'ll come back here after paying.')}
          </Txt>
        </View>
      ) : null}
    </Card>
  )
}

function Amount({ label, value, strong }: { label: string; value: number; strong?: boolean }) {
  return (
    <View style={{ flex: 1, gap: 2 }}>
      <Txt variant="small" tone="muted">
        {label}
      </Txt>
      <Txt weight={strong ? 'semibold' : undefined}>{naira(value)}</Txt>
    </View>
  )
}
