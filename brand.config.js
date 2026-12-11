/**
 * Schola (family app) branding: change logos and colours here.
 *
 * - Phone icon, Android icon layers, splash: used at BUILD time by app.config.js.
 *   After changing them, make a new build (eas build) to see them on a phone.
 * - Colours: shared with the app (src/core/brand.ts reads them from here).
 * - In-app logos (sign-in screen, headers, animated splash) are listed in src/core/brand.ts,
 *   because the app bundler needs those image paths written out in that file.
 *
 * Artwork lives in assets/brand/ (cut from assets/app-icons/logos.png).
 */
module.exports = {
  colors: {
    navy: '#0B2D5B',
    blue: '#0066FF',
    green: '#00C896',
  },

  /** The icon on the phone's home screen (iOS and older Android). 1024×1024, no transparency. */
  appIcon: './assets/brand/icon.png',

  /** Android 8+ adaptive icon: the phone masks it to a circle, squircle, etc. */
  android: {
    foreground: './assets/brand/android-foreground.png', // keep the logo inside the middle 66%
    background: './assets/brand/android-background.png',
    monochrome: './assets/brand/android-monochrome.png', // white silhouette for themed icons
    backgroundColor: '#0B2D5B',
  },

  /** The first screen while the app starts; the animated version (src/features/brand-splash.tsx) takes over from it. */
  splash: {
    image: './assets/brand/splash.png',
    backgroundColor: '#0B2D5B',
    imageWidth: 120,
  },

  /** Notification icon tint on Android. */
  notificationColor: '#0066FF',

  favicon: './assets/brand/favicon.png',
}
