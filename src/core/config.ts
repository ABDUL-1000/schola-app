import Constants from 'expo-constants'

/**
 * Where the API is. EXPO_PUBLIC_API_URL (e.g. in .env.development.local) wins,
 * so a phone on your Wi-Fi can reach your computer's backend.
 */
export const API_URL: string =
  process.env.EXPO_PUBLIC_API_URL || (Constants.expoConfig?.extra?.apiUrl as string | undefined) || 'https://api.schola.com.ng/api/v1'

/** https://api.schola.com.ng (the socket server lives at the API's origin). */
export const API_ORIGIN = API_URL.replace(/^(https?:\/\/[^/]+).*$/, '$1')

/** The parent website (Paystack returns there after paying in the app, then hands back to the app). */
export const PARENT_WEB_URL: string = (process.env.EXPO_PUBLIC_PARENT_WEB_URL || 'https://guardian.schola.com.ng').replace(/\/$/, '')
