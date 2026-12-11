// Applies brand.config.js on top of app.json, so logos and colours are changed in one place.
const brand = require('./brand.config')

/** Replace a plugin's options in the plugins list (or add it). */
function withPluginOptions(plugins, name, options) {
  const list = plugins ?? []
  const i = list.findIndex((p) => (Array.isArray(p) ? p[0] : p) === name)
  const entry = [name, { ...(i >= 0 && Array.isArray(list[i]) ? list[i][1] : {}), ...options }]
  return i >= 0 ? list.map((p, j) => (j === i ? entry : p)) : [...list, entry]
}

module.exports = ({ config }) => {
  let plugins = withPluginOptions(config.plugins, 'expo-splash-screen', {
    image: brand.splash.image,
    backgroundColor: brand.splash.backgroundColor,
    imageWidth: brand.splash.imageWidth,
    // Same navy splash in dark mode.
    dark: { image: brand.splash.image, backgroundColor: brand.splash.backgroundColor },
  })


  return {
    ...config,
    icon: brand.appIcon,
    android: {
      ...config.android,
      adaptiveIcon: {
        foregroundImage: brand.android.foreground,
        backgroundImage: brand.android.background,
        monochromeImage: brand.android.monochrome,
        backgroundColor: brand.android.backgroundColor,
      },
    },
    web: { ...config.web, favicon: brand.favicon },
    plugins,
  }
}
