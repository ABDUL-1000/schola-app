import { useQuery } from '@tanstack/react-query'
import { getCached } from '@/core/offline-cache'

/** A child linked to the signed-in parent (GET /guardian/students). */
export interface Child {
  id: string
  fullname: string | null
  firstName: string | null
  lastName: string | null
  regNumber: string | null
  profileImage: string | null
  /** "JSS 1 Gold", or a programme and level for universities. */
  placement: string | null
  school: { id: string; schoolName: string; logo: string | null; institutionType: string | null } | null
  relationship: string | null
  /** School fees still owed (naira). */
  feesOwed?: number
  /** University / polytechnic student (results work differently). */
  tertiary?: boolean
}

export const childName = (c: Child) => c.fullname || [c.firstName, c.lastName].filter(Boolean).join(' ') || 'Your child'

export function useChildren() {
  return useQuery({ queryKey: ['guardian', 'children'], queryFn: () => getCached<Child[]>('/guardian/students') })
}
