import { useState } from 'react'
import { Image, View } from 'react-native'
import { router } from 'expo-router'
import { Ionicons } from '@expo/vector-icons'
import { errorText } from '@/core/api'
import { Button, Card, Loading, Notice, PageHeader, Screen, Txt, useColors } from '@/core/ui'
import { radius, space } from '@/core/theme'
import Svg, { Path, Rect } from 'react-native-svg'
import { idCardVerifyUrl, useIdCard } from './api'
import { qrPath } from './qr'
import type { Who } from './api'
import { idCardHtml, sharePdf } from './pdf'

import { tr } from '@/core/i18n'
/** The student ID card, in the school's colours, with a PDF to save or print. */
export function IdCardScreen({ who, subtitle }: { who: Who; subtitle?: string }) {
  const c = useColors()
  const q = useIdCard(who)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const download = async () => {
    if (!q.data) return
    setBusy(true)
    setError(null)
    try {
      await sharePdf(idCardHtml(q.data), `${q.data.person.fullname} – ID card`)
    } catch (e) {
      setError(errorText(e, "Couldn't make the PDF"))
    }
    setBusy(false)
  }

  const d = q.data
  const primary = d?.template?.primaryColor || c.primary
  const accent = d?.template?.accentColor || '#F5A623'
  const until = d?.template?.validUntil || d?.session?.endDate

  return (
    <Screen refreshing={q.isRefetching} onRefresh={() => void q.refetch()}>
      <PageHeader title={tr('ID card')} subtitle={subtitle} onBack={() => router.back()} />
      {q.isLoading ? (
        <Loading />
      ) : q.error || !d ? (
        <Notice tone="danger" text={errorText(q.error, "Couldn't load the ID card")} />
      ) : d.person.locked ? (
        <Notice text={d.message ?? tr('This ID card isn\'t available yet. Please ask the school.')} />
      ) : (
        <>
          <View style={{ borderRadius: radius.lg, overflow: 'hidden', backgroundColor: c.card, borderWidth: 1, borderColor: c.border }}>
            <View style={{ backgroundColor: primary, padding: space(3), flexDirection: 'row', alignItems: 'center', gap: space(2) }}>
              {d.school.logo ? <Image source={{ uri: d.school.logo }} style={{ width: 36, height: 36, borderRadius: 6, backgroundColor: '#fff' }} resizeMode="contain" /> : null}
              <View style={{ flex: 1 }}>
                <Txt weight="bold" style={{ color: '#fff' }} numberOfLines={2}>
                  {d.school.schoolName}
                </Txt>
                <Txt variant="small" style={{ color: '#fff', opacity: 0.85 }}>
                  {d.template?.studentTitle || 'STUDENT ID CARD'}
                </Txt>
              </View>
            </View>
            <View style={{ flexDirection: 'row', gap: space(3), padding: space(3) }}>
              {d.person.photo ? (
                <Image source={{ uri: d.person.photo }} style={{ width: 90, height: 110, borderRadius: radius.sm, borderWidth: 3, borderColor: accent }} />
              ) : (
                <View style={{ width: 90, height: 110, borderRadius: radius.sm, borderWidth: 3, borderColor: accent, backgroundColor: c.appBg, alignItems: 'center', justifyContent: 'center' }}>
                  <Ionicons name="person" size={40} color={c.muted} />
                </View>
              )}
              <View style={{ flex: 1, gap: 2 }}>
                <Txt variant="title">{d.person.fullname}</Txt>
                <Line label={tr('ID no.')} value={d.person.idNumber} />
                <Line label={tr('Class')} value={d.person.className} />
                <Line label={tr('Department')} value={d.person.department} />
                <Line label={tr('Gender')} value={d.person.gender} />
                <Line label={tr('Blood group')} value={d.person.bloodGroup} />
                <Line label={tr('Valid till')} value={until ? new Date(until).toDateString() : null} />
              </View>
            </View>
            <View style={{ height: 8, backgroundColor: accent }} />
          </View>
          {idCardVerifyUrl(d) ? <VerifyQr value={idCardVerifyUrl(d)!} /> : null}
          {d.person.emergencyName || d.person.emergencyPhone ? (
            <Card>
              <Txt variant="small" tone="muted">
                {tr('In an emergency')}
              </Txt>
              <Txt weight="semibold">{[d.person.emergencyName, d.person.emergencyPhone].filter(Boolean).join(' · ')}</Txt>
            </Card>
          ) : null}
          <Button title={tr('Download PDF')} icon={<Ionicons name="download-outline" size={18} color={c.white} />} loading={busy} onPress={() => void download()} />
          {error ? <Notice tone="danger" text={error} /> : null}
        </>
      )}
    </Screen>
  )
}

/** The card's QR code: scanning it opens the school's page confirming whose card this is. */
function VerifyQr({ value }: { value: string }) {
  const p = qrPath(value)
  if (!p) return null
  return (
    <Card style={{ alignItems: 'center' }}>
      <Svg width={150} height={150} viewBox={`0 0 ${p.n} ${p.n}`}>
        <Rect width={p.n} height={p.n} fill="#fff" />
        <Path d={p.d} fill="#111827" />
      </Svg>
      <Txt variant="small" tone="muted" style={{ textAlign: 'center' }}>
        {tr('Scan to check this card is genuine. It opens the school\'s page showing who it belongs to.')}
      </Txt>
    </Card>
  )
}

function Line({ label, value }: { label: string; value: string | null | undefined }) {
  if (!value) return null
  return (
    <Txt variant="small">
      <Txt variant="small" tone="muted">
        {label}:{' '}
      </Txt>
      {value}
    </Txt>
  )
}
