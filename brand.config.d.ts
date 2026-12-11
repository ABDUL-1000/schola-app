// Types for brand.config.js (a plain JS file so app.config.js can read it at build time).
declare const brand: {
  colors: { navy: string; blue: string; green: string }
  appIcon: string
  android: { foreground: string; background: string; monochrome: string; backgroundColor: string }
  splash: { image: string; backgroundColor: string; imageWidth: number }
  notificationColor: string
  favicon: string
}
export = brand
