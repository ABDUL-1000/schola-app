import { View } from 'react-native'
import { router } from 'expo-router'
import { Ionicons } from '@expo/vector-icons'
import { useQuery } from '@tanstack/react-query'
import { errorText, get } from '@/core/api'
import { Card, Empty, Loading, Notice, PageHeader, Screen, Txt, useColors } from '@/core/ui'
import { radius, space } from '@/core/theme'
import type { Who } from './api'

import { tr } from '@/core/i18n'

interface Data {
  className: string | null
  senior: boolean
  department: { id: string; name: string } | null
  departmentFromClass: boolean
  subjects: { id: string; name: string; teacher: string | null; department: string | null }[]
}

/** The subjects the student (or one child) takes, and their department in a senior class. */
export function SubjectsScreen({ who, subtitle }: { who: Who; subtitle?: string }) {
  const c = useColors()
  const url = who === 'me' ? '/student/subjects' : `/guardian/students/${who.child}/subjects`
  const q = useQuery({ queryKey: ['subjects', who === 'me' ? 'me' : who.child], queryFn: () => get<Data>(url) })
  const d = q.data
  const core = (d?.subjects ?? []).filter((s) => !s.department)
  const dept = (d?.subjects ?? []).filter((s) => s.department)

  const list = (items: Data['subjects']) => (
    <Card style={{ gap: 0, paddingVertical: space(1) }}>
      {items.map((s, i) => (
        <View key={s.id} style={{ flexDirection: 'row', alignItems: 'center', gap: space(3), paddingVertical: space(2.5), borderTopWidth: i ? 1 : 0, borderTopColor: c.border }}>
          <View style={{ width: 36, height: 36, borderRadius: radius.sm, backgroundColor: c.primarySoft, alignItems: 'center', justifyContent: 'center' }}>
            <Ionicons name="book-outline" size={18} color={c.primary} />
          </View>
          <View style={{ flex: 1 }}>
            <Txt weight="semibold">{s.name}</Txt>
            <Txt variant="small" tone="muted">{s.teacher ?? tr('Teacher not assigned yet')}</Txt>
          </View>
        </View>
      ))}
    </Card>
  )

  return (
    <Screen refreshing={q.isRefetching} onRefresh={() => void q.refetch()}>
      <PageHeader title={who === 'me' ? tr('My subjects') : tr('Subjects')} subtitle={subtitle} onBack={() => router.back()} />
      {q.error ? <Notice tone="danger" text={errorText(q.error, "Couldn't load the subjects")} /> : null}
      {q.isLoading ? <Loading /> : null}
      {d && !d.className ? <Empty title={who === 'me' ? tr('You are not in a class yet.') : tr('Your child is not in a class yet.')} /> : null}
      {d?.className ? (
        <>
          <View style={{ flexDirection: 'row', gap: space(2) }}>
            <Card style={{ flex: 1, gap: 2 }}>
              <Txt variant="small" tone="muted">{tr('Class')}</Txt>
              <Txt weight="semibold">{d.className}</Txt>
            </Card>
            {d.senior ? (
              <Card style={{ flex: 1, gap: 2 }}>
                <Txt variant="small" tone="muted">{tr('Department')}</Txt>
                <Txt weight="semibold" tone={d.department ? 'default' : 'warning'}>{d.department?.name ?? tr('Not chosen yet')}</Txt>
              </Card>
            ) : null}
          </View>
          {d.senior && !d.department ? <Notice text={tr('No department yet, so every subject on the class is shown. The school sets the department (Science, Arts, Commercial…).')} /> : null}
          {!d.subjects.length ? <Empty title={tr('No subjects on the class yet.')} /> : null}
          {core.length ? (
            <>
              {dept.length ? <Txt variant="small" weight="semibold" tone="muted">{tr('For everyone in the class')}</Txt> : null}
              {list(core)}
            </>
          ) : null}
          {dept.length ? (
            <>
              <Txt variant="small" weight="semibold" tone="muted">{d.department ? tr('{{dept}} subjects', { dept: d.department.name }) : tr('Department subjects')}</Txt>
              {list(dept)}
            </>
          ) : null}
        </>
      ) : null}
    </Screen>
  )
}
