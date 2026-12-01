import type { App } from 'vue'
import { createVuetify } from 'vuetify'
import defaults from './defaults'
import { icons } from './icons'

import 'vuetify/styles'

/** StudySmart admin theme. Change the colours here; components inherit them. */
export default function (app: App) {
  const vuetify = createVuetify({
    defaults,
    icons,
    theme: {
      defaultTheme: 'light',
      themes: {
        light: {
          dark: false,
          colors: { primary: '#2563eb', secondary: '#64748b', success: '#16a34a', warning: '#f59e0b', error: '#dc2626', info: '#0ea5e9', background: '#f5f7fb', surface: '#ffffff' },
        },
        dark: {
          dark: true,
          colors: { primary: '#60a5fa', secondary: '#94a3b8', success: '#22c55e', warning: '#fbbf24', error: '#f87171', info: '#38bdf8', background: '#0f172a', surface: '#1e293b' },
        },
      },
    },
  })

  app.use(vuetify)
}
