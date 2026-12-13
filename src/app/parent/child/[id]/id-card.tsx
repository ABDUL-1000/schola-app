import { useLocalSearchParams } from 'expo-router'
import { IdCardScreen } from '@/features/school/id-card-screen'

export default function ChildIdCard() {
  const { id, name } = useLocalSearchParams<{ id: string; name?: string }>()
  return <IdCardScreen who={{ child: id }} subtitle={name} />
}
