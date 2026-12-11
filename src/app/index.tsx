import { Redirect } from 'expo-router'
import { useAuth } from '@/core/auth'

/** The app's start: send each account to its own dashboard. */
export default function Start() {
  const { status, role } = useAuth()
  if (status !== 'signedIn') return <Redirect href="/sign-in" />
  return <Redirect href={role === 'STUDENT' ? '/student' : '/parent'} />
}
