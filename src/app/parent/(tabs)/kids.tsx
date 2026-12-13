import { Redirect } from 'expo-router'

/** The Kids tab only opens Kids mode (see the tab's press handler); this covers deep links. */
export default function KidsTab() {
  return <Redirect href="/kids" />
}
