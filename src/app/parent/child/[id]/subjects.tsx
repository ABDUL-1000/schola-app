import { useLocalSearchParams } from 'expo-router'
import { SubjectsScreen } from '@/features/school/subjects-screen'

export default function ChildSubjects() {
  const { id, name } = useLocalSearchParams<{ id: string; name?: string }>()
  return <SubjectsScreen who={{ child: id }} subtitle={name} />
}
