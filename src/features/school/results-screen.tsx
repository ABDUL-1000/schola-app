import { useState } from 'react'
import { Pressable, ScrollView, View } from 'react-native'
import { router } from 'expo-router'
import { Ionicons } from '@expo/vector-icons'
import { errorText } from '@/core/api'
import { Badge, Button, Card, Empty, Loading, Notice, PageHeader, Screen, Txt, useColors } from '@/core/ui'
import { radius, space } from '@/core/theme'
import { useReportCard, useResultHistory } from './api'
import type { ReportCard, Who } from './api'
import { reportCardHtml, sharePdf } from './pdf'

import { tr } from '@/core/i18n'
/** Published report cards by term, with a PDF to save or send. Parents and students. */
export function ResultsScreen({ who, subtitle, tab }: { who: Who; subtitle?: string; tab?: boolean }) {
  const c = useColors()
  const history = useResultHistory(who)
  const [picked, setPicked] = useState<string | null>(null)
  const latest = (history.data ?? []).flatMap((s) => [...s.terms].reverse()).find((t) => t.isPublished)?.termId ?? null
  const termId = picked ?? latest
  const card = useReportCard(who, termId)

  return (
    <Screen refreshing={history.isRefetching} onRefresh={() => void history.refetch()}>
      <PageHeader title={tr('Results')} subtitle={subtitle} onBack={tab ? undefined : () => router.back()} />
      {history.isLoading ? (
        <Loading />
      ) : history.error ? (
        <Notice tone="danger" text={errorText(history.error, "Couldn't load results")} />
      ) : !history.data?.length ? (
        <Empty icon={<Ionicons name="document-text-outline" size={36} color={c.muted} />} title={tr('No results yet')} text={tr('Report cards appear here once the school publishes them.')} />
      ) : (
        <>
          {history.data.map((s) => (
            <View key={s.sessionId} style={{ gap: space(1.5) }}>
              <Txt variant="small" tone="muted" weight="semibold">
                {tr('{{toUpperCase}} SESSION', { toUpperCase: s.sessionName.toUpperCase() })}
              </Txt>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: space(2) }}>
                {s.terms.map((t) => {
                  const on = t.termId === termId
                  return (
                    <Pressable
                      key={t.termId}
                      disabled={!t.isPublished}
                      onPress={() => setPicked(t.termId)}
                      accessibilityRole="button"
                      accessibilityState={{ selected: on, disabled: !t.isPublished }}
                      style={{ minWidth: 130, padding: space(3), borderRadius: radius.md, backgroundColor: on ? c.primarySoft : c.card, borderWidth: 2, borderColor: on ? c.primary : c.border, opacity: t.isPublished ? 1 : 0.55, gap: 2 }}
                    >
                      <Txt weight="semibold">{t.termName}</Txt>
                      <Txt variant="small" tone="muted">
                        {t.isPublished ? `${t.overallPercentage ?? '–'}% · ${t.classPositionFormatted ?? t.overallGrade ?? ''}` : 'Not published'}
                      </Txt>
                    </Pressable>
                  )
                })}
              </ScrollView>
            </View>
          ))}
          {!termId ? null : card.isLoading ? <Loading /> : card.error || !card.data ? <Notice tone="danger" text={errorText(card.error, "Couldn't load this report card")} /> : <Sheet r={card.data} />}
        </>
      )}
    </Screen>
  )
}

function Sheet({ r }: { r: ReportCard }) {
  const c = useColors()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const s = r.reportSheet
  const download = async () => {
    setBusy(true)
    setError(null)
    try {
      await sharePdf(reportCardHtml(r), `${r.student.fullname} – ${r.term.name} report card`)
    } catch (e) {
      setError(errorText(e, "Couldn't make the PDF"))
    }
    setBusy(false)
  }
  return (
    <>
      <Card>
        <Txt variant="title">
          {r.term.name} · {r.term.sessionName}
        </Txt>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space(2) }}>
          <Stat label={tr('Average')} value={`${s.overallPercentage}%`} />
          <Stat label={tr('Grade')} value={s.overallGrade ?? '–'} />
          <Stat label={tr('Position')} value={s.classPositionFormatted ? `${s.classPositionFormatted}${s.totalStudentsInClass ? ` of ${s.totalStudentsInClass}` : ''}` : '–'} />
          <Stat label={tr('Attendance')} value={s.timesSchoolOpened ? `${s.timesPresent ?? 0}/${s.timesSchoolOpened}` : '–'} />
        </View>
        <Button title={tr('Download PDF')} icon={<Ionicons name="download-outline" size={18} color={c.white} />} loading={busy} onPress={() => void download()} />
        {error ? <Notice tone="danger" text={error} /> : null}
      </Card>
      <Card>
        {r.subjects.map((sub, i) => (
          <View key={sub.id} style={{ flexDirection: 'row', alignItems: 'center', gap: space(2), paddingVertical: space(2), borderTopWidth: i ? 1 : 0, borderTopColor: c.border }}>
            <View style={{ flex: 1 }}>
              <Txt weight="semibold">{sub.subjectName}</Txt>
              <Txt variant="small" tone="muted">
                {tr('CA {{caTotal}} · Exam {{examTotal}}{{value}}', { caTotal: sub.caTotal, examTotal: sub.examTotal, value: sub.subjectPositionFormatted ? ` · ${sub.subjectPositionFormatted}` : '' })}
              </Txt>
            </View>
            <Txt weight="semibold">{sub.totalScore}</Txt>
            <Badge label={sub.grade} tone={/^[AB]/i.test(sub.grade) ? 'success' : /^[CD]/i.test(sub.grade) ? 'primary' : 'warning'} />
          </View>
        ))}
      </Card>
      {s.formTeacherRemark || s.principalRemark ? (
        <Card>
          {s.formTeacherRemark ? (
            <Txt>
              <Txt weight="semibold">{tr('Form teacher:')}{' '}</Txt>
              {s.formTeacherRemark}
            </Txt>
          ) : null}
          {s.principalRemark ? (
            <Txt>
              <Txt weight="semibold">{tr('Principal:')}{' '}</Txt>
              {s.principalRemark}
            </Txt>
          ) : null}
        </Card>
      ) : null}
    </>
  )
}

function Stat({ label, value }: { label: string; value: string }) {
  const c = useColors()
  return (
    <View style={{ flexGrow: 1, flexBasis: '45%', backgroundColor: c.appBg, borderRadius: radius.md, padding: space(3) }}>
      <Txt variant="small" tone="muted">
        {label}
      </Txt>
      <Txt variant="title">{value}</Txt>
    </View>
  )
}
