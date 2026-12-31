import { useLocalSearchParams } from 'expo-router'
import { CalendarScreen } from '@/features/school/calendar-screen'

export default function ChildCalendar() {
  const { id, name } = useLocalSearchParams<{ id: string; name?: string }>()
  return <CalendarScreen who={{ child: id }} subtitle={name} />
}
