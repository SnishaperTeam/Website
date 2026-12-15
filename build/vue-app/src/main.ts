import 'bootstrap/dist/css/bootstrap.min.css'
import './assets/main.css'

import { createApp } from 'vue'
import { addCollection } from '@iconify/vue'
import App from './App.vue'
import router from './router'
import mdiIcons from './data/icons-mdi.json'
import simpleIcons from './data/icons-simple.json'

// 本地注册站点用到的全部图标：不再依赖 api.iconify.design 在线加载
addCollection(mdiIcons)
addCollection(simpleIcons)

const app = createApp(App)
app.use(router)

const savedPath = localStorage.getItem('vue-router-redirect')
if (savedPath) {
  localStorage.removeItem('vue-router-redirect')
  window.history.replaceState(null, '', savedPath)
}

app.mount('#app')