import { createApp } from 'vue'
import App from './App.vue'

import { registerPlugins } from '@/utils/plugins'
import Vue3Notification from 'vue3-notification'
import Vue3ConfirmDialogBox from 'vue3-confirm-dialog-box'
import { initSnotifyHelper } from '@/composable/useSnotify'

import 'remixicon/fonts/remixicon.css'
import 'vue3-confirm-dialog-box/style'
import './studysmart/styles.css'

const app = createApp(App)

registerPlugins(app)

// Toasts (vue3-notification) and confirm dialogs, the same setup as the consultancy admin.
app.use(Vue3Notification)
app.use(Vue3ConfirmDialogBox, { componentName: 'Vue3ConfirmDialogBox' })
initSnotifyHelper((app.config.globalProperties as any).$snotify)

app.mount('#app')
