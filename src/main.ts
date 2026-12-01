import { createApp } from 'vue'
import App from './App.vue'

import { registerPlugins } from '@/utils/plugins'

import 'remixicon/fonts/remixicon.css'
import './studysmart/styles.css'

const app = createApp(App)

registerPlugins(app)

app.mount('#app')
