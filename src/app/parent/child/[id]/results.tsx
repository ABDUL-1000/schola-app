import { useLocalSearchParams } from 'expo-router'
import { ResultsScreen } from '@/features/school/results-screen'

export default function ChildResults() {
  const { id, name } = useLocalSearchParams<{ id: string; name?: string }>()
  return <ResultsScreen who={{ child: id }} subtitle={name} />
}
