import type { App } from "vue"
import { createRouter, createWebHistory } from "vue-router"
import { studySmartRoutes } from "@/studysmart/routes"

const router = createRouter({
  history: createWebHistory(),
  routes: [
    ...studySmartRoutes,
    { path: "/", redirect: "/studysmart" },
    { path: "/:pathMatch(.*)*", redirect: "/studysmart" },
  ],
  scrollBehavior(to) {
    if (to.hash) return { el: to.hash, behavior: "smooth", top: 60 }

    return { top: 0 }
  },
})

export { router }

export default function (app: App) {
  app.use(router)
}
