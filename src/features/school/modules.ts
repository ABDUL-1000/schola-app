import { useQuery } from '@tanstack/react-query'
import { getCached } from '@/core/offline-cache'

/**
 * Which parts of Schola the school's plan includes (the server's utils/modules.ts).
 * Screens the plan leaves out are hidden. While loading, everything shows.
 */
type Modules = { modules: string[] } | null

export const useStudentModules = () =>
  useQuery({ queryKey: ['school-modules', 'student'], queryFn: () => getCached<Modules>('/student/modules'), staleTime: 5 * 60 * 1000 })

export const useChildModules = (studentId: string | undefined) =>
  useQuery({
    queryKey: ['school-modules', 'child', studentId],
    queryFn: () => getCached<Modules>(`/guardian/students/${studentId}/modules`),
    enabled: !!studentId,
    staleTime: 5 * 60 * 1000,
  })

/** (module) => included. True while the plan is loading or unknown. */
export const allows = (data: Modules | undefined) => (module: string) => !data || data.modules.includes(module)
