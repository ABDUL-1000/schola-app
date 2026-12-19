import { useEffect, useState } from 'react'
import { useColorScheme } from 'react-native'
import { Stack } from 'expo-router'
import { StatusBar } from 'expo-status-bar'
import * as SplashScreen from 'expo-splash-screen'
import { useFonts } from 'expo-font'
import { Poppins_400Regular } from '@expo-google-fonts/poppins/400Regular'
import { Poppins_500Medium } from '@expo-google-fonts/poppins/500Medium'
import { Poppins_600SemiBold } from '@expo-google-fonts/poppins/600SemiBold'
import { Poppins_700Bold } from '@expo-google-fonts/poppins/700Bold'
import { Fredoka_400Regular } from '@expo-google-fonts/fredoka/400Regular'
import { Fredoka_500Medium } from '@expo-google-fonts/fredoka/500Medium'
import { Fredoka_600SemiBold } from '@expo-google-fonts/fredoka/600SemiBold'
import { Fredoka_700Bold } from '@expo-google-fonts/fredoka/700Bold'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { SafeAreaProvider } from 'react-native-safe-area-context'
import { KeyboardProvider } from 'react-native-keyboard-controller'
import { AuthProvider, useAuth } from '@/core/auth'
import { colors, darkColors } from '@/core/theme'
import { loadTheme } from '@/core/appearance'
import { BrandSplash } from '@/features/brand-splash'
import { AppUpdates } from '@/core/app-updates'
import { languageBase, loadLanguage, syncLanguage } from '@/core/i18n'
import { useOfflineDownload } from '@/features/offline-download'

void SplashScreen.preventAutoHideAsync()
// Light / dark / same as phone.
void loadTheme()
// The language saved on this phone (Arabic also turns the layout right to left).
const languageReady = loadLanguage().catch(() => 'en')

const queryClient = new QueryClient({
  defaultOptions: { queries: { retry: 1, staleTime: 15_000 } },
})

export default function RootLayout() {
  const [langReady, setLangReady] = useState(false)
  useEffect(() => {
    void languageReady.then(() => setLangReady(true))
  }, [])
  const [fontsLoaded, fontError] = useFonts({
    Poppins_400Regular,
    Poppins_500Medium,
    Poppins_600SemiBold,
    Poppins_700Bold,
    // Kids mode font
    Fredoka_400Regular,
    Fredoka_500Medium,
    Fredoka_600SemiBold,
    Fredoka_700Bold,
  })

  // The native splash stays up until the animated one (BrandSplash) draws its first frame and takes over.
  if ((!fontsLoaded && !fontError) || !langReady) return null
  return (
    <SafeAreaProvider>
      <KeyboardProvider>
        <QueryClientProvider client={queryClient}>
          <AuthProvider>
            <Navigator />
          </AuthProvider>
        </QueryClientProvider>
      </KeyboardProvider>
    </SafeAreaProvider>
  )
}

/** Signed out → sign-in. Parent → /parent. Student → /student (index.tsx sends each to the right one). */
function Navigator() {
  const { status, role } = useAuth()
  const dark = useColorScheme() === 'dark'
  const c = dark ? darkColors : colors
  const signedIn = status === 'signedIn'

  // Signed in: follow the server's language for this person (their choice, else the school's).
  useEffect(() => {
    if (signedIn && role) void syncLanguage(languageBase(role))
  }, [signedIn, role])

  // Save results, report cards, fees and more for offline use, without opening each screen.
  useOfflineDownload(signedIn ? role : null)

  return (
    <>
      {status !== 'loading' ? (
        <>
          <StatusBar style={dark ? 'light' : 'dark'} />
          <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: c.appBg } }}>
            <Stack.Screen name="index" />
            <Stack.Protected guard={status === 'signedOut'}>
              <Stack.Screen name="sign-in" />
            </Stack.Protected>
            <Stack.Protected guard={signedIn && role === 'GUARDIAN'}>
              <Stack.Screen name="parent" />
              <Stack.Screen name="kids" />
            </Stack.Protected>
            <Stack.Protected guard={signedIn && role === 'STUDENT'}>
              <Stack.Screen name="student" />
            </Stack.Protected>
          </Stack>
        </>
      ) : null}
      {status !== 'loading' ? <AppUpdates /> : null}
      <BrandSplash ready={status !== 'loading'} />
    </>
  )
}
