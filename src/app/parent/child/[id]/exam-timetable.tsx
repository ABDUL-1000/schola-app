import { useLocalSearchParams } from 'expo-router'
import { ExamTimetableScreen } from '@/features/school/exam-timetable-screen'

export default function ChildExamTimetable() {
  const { id, name } = useLocalSearchParams<{ id: string; name?: string }>()
  return <ExamTimetableScreen who={{ child: id }} subtitle={name} />
}
