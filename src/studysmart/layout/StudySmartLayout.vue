<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { useTheme } from 'vuetify'
import { studySmartAdminApi } from '../api/studySmartAdminApi'
import { studySmartSession } from '../api/client'
import FeedbackHost from '../components/FeedbackHost.vue'

/**
 * Admin shell, structured like the consultancy admin: a sticky top bar (menu toggle, breadcrumb, theme, account),
 * a vertical navigation with collapsible sections, and a content area with one page padding.
 */
const router = useRouter()
const route = useRoute()
const theme = useTheme()
const user = computed(() => studySmartSession.getUser())
const drawer = ref(true)
const isDark = computed(() => theme.global.name.value === 'dark')

try {
  const saved = window.localStorage.getItem('studysmart_theme')
  if (saved === 'light' || saved === 'dark') theme.global.name.value = saved
} catch {
  // Storage unavailable: keep the default theme.
}
const toggleTheme = () => {
  theme.global.name.value = isDark.value ? 'light' : 'dark'
  try {
    window.localStorage.setItem('studysmart_theme', theme.global.name.value)
  } catch {
    // The choice lasts for this visit only.
  }
}

interface NavItem { title: string; to: string; icon: string; permission?: string }
interface NavSection { key: string; title: string; icon: string; items: NavItem[] }

/** Navigation. Each section is collapsible; sections the user cannot use are hidden. */
const sections: NavSection[] = [
  {
    key: 'dashboard', title: 'Dashboard', icon: 'ri-dashboard-line',
    items: [{ title: 'Overview', to: '/studysmart', icon: 'ri-home-smile-line' }],
  },
  {
    key: 'learning', title: 'Learning', icon: 'ri-book-open-line',
    items: [
      { title: 'Subjects and topics', to: '/studysmart/subjects', icon: 'ri-node-tree' },
      { title: 'Algorithm settings', to: '/studysmart/algorithm', icon: 'ri-settings-3-line', permission: 'studysmart.settings.manage' },
      { title: 'Relevance judging', to: '/studysmart/relevance', icon: 'ri-scales-3-line', permission: 'studysmart.content.manage' },
      { title: 'Evaluation', to: '/studysmart/evaluation', icon: 'ri-flask-line', permission: 'studysmart.settings.manage' },
    ],
  },
  {
    key: 'people', title: 'People', icon: 'ri-group-line',
    items: [
      { title: 'Students', to: '/studysmart/students', icon: 'ri-user-3-line', permission: 'studysmart.users.manage' },
      { title: 'Staff and roles', to: '/studysmart/staff', icon: 'ri-team-line', permission: 'studysmart.users.manage' },
      { title: 'Messages', to: '/studysmart/messages', icon: 'ri-inbox-line' },
      { title: 'Audit log', to: '/studysmart/audit', icon: 'ri-history-line', permission: 'studysmart.audit.view' },
      { title: 'Mail log', to: '/studysmart/mail-log', icon: 'ri-mail-send-line' },
    ],
  },
  {
    key: 'content', title: 'Website', icon: 'ri-article-line',
    items: [
      { title: 'Blog posts', to: '/studysmart/content/blog_post', icon: 'ri-article-line' },
      { title: 'Blog categories', to: '/studysmart/content/blog_category', icon: 'ri-price-tag-3-line' },
      { title: 'News and updates', to: '/studysmart/content/news_update', icon: 'ri-newspaper-line' },
      { title: 'Notices', to: '/studysmart/content/notice', icon: 'ri-notification-2-line' },
      { title: 'Media library', to: '/studysmart/media', icon: 'ri-image-line' },
      { title: 'Downloads', to: '/studysmart/content/download', icon: 'ri-download-cloud-2-line' },
      { title: 'Galleries', to: '/studysmart/content/album', icon: 'ri-gallery-line' },
      { title: 'Gallery images', to: '/studysmart/content/album_image', icon: 'ri-image-2-line' },
      { title: 'Sliders', to: '/studysmart/content/slider', icon: 'ri-slideshow-line' },
      { title: 'Popups', to: '/studysmart/content/popup', icon: 'ri-chat-1-line' },
      { title: 'Menu items', to: '/studysmart/content/menu_item', icon: 'ri-menu-line' },
      { title: 'Team', to: '/studysmart/content/team_member', icon: 'ri-user-star-line' },
      { title: 'Our services', to: '/studysmart/content/service', icon: 'ri-service-line' },
      { title: 'Certifications', to: '/studysmart/content/certification', icon: 'ri-award-line' },
      { title: 'Vacancies', to: '/studysmart/content/vacancy', icon: 'ri-briefcase-line' },
      { title: 'CMS pages', to: '/studysmart/cms', icon: 'ri-file-text-line' },
      { title: 'FAQs', to: '/studysmart/faqs', icon: 'ri-question-answer-line' },
      { title: 'Testimonials', to: '/studysmart/testimonials', icon: 'ri-chat-quote-line' },
    ],
  },
  {
    key: 'settings', title: 'Settings', icon: 'ri-settings-4-line',
    items: [
      { title: 'Site settings', to: '/studysmart/settings', icon: 'ri-palette-line' },
      { title: 'Email design', to: '/studysmart/emails', icon: 'ri-mail-line' },
      { title: 'Profile and security', to: '/studysmart/profile', icon: 'ri-user-settings-line' },
    ],
  },
]

const can = (permission?: string) => !permission || (user.value?.permissions ?? []).includes(permission)
const visibleSections = computed(() =>
  sections
    .map(s => ({ ...s, items: s.items.filter(i => can(i.permission)) }))
    .filter(s => s.items.length > 0),
)

/** Which section holds the current page. That section opens by default. */
const isActive = (to: string) => route.path === to || (to !== '/studysmart' && route.path.startsWith(`${to}/`)) || route.path === to
const activeSection = computed(() => visibleSections.value.find(s => s.items.some(i => isActive(i.to)))?.key)
const openSections = ref<string[]>([])
watch(activeSection, (key) => {
  if (key && !openSections.value.includes(key)) openSections.value = [...openSections.value, key]
}, { immediate: true })

/** Breadcrumb: section › page. Falls back to the route title. */
const crumbs = computed(() => {
  const section = sections.find(s => s.items.some(i => isActive(i.to)))
  const item = section?.items.find(i => isActive(i.to))
  if (section && item) return [section.title, item.title]

  return [(route.meta.title as string) || 'StudySmart']
})

const initials = computed(() => (user.value?.name ?? '?').split(' ').map(p => p[0]).join('').slice(0, 2).toUpperCase())

const logout = async () => {
  try {
    await studySmartAdminApi.logout()
  } catch {
    // The token may already be invalid; clear the local session regardless.
  }
  studySmartSession.clear()
  router.push({ name: 'studysmart-login' })
}
</script>

<template>
  <v-layout class="admin-shell">
    <!-- Top bar -->
    <v-app-bar flat border="b" height="64" class="admin-topbar px-2">
      <v-app-bar-nav-icon aria-label="Toggle navigation" @click="drawer = !drawer" />
      <nav aria-label="Breadcrumb" class="d-flex align-center ga-2 ml-1 text-body-2 min-width-0">
        <span class="text-medium-emphasis text-truncate">{{ crumbs[0] }}</span>
        <template v-for="c in crumbs.slice(1)" :key="c">
          <span class="text-medium-emphasis" aria-hidden="true">/</span>
          <span class="font-weight-semibold text-truncate">{{ c }}</span>
        </template>
      </nav>
      <v-spacer />
      <v-tooltip :text="isDark ? 'Light theme' : 'Dark theme'" location="bottom">
        <template #activator="{ props: tip }">
          <v-btn v-bind="tip" :icon="isDark ? 'ri-sun-line' : 'ri-moon-line'" variant="text" :aria-label="isDark ? 'Switch to light theme' : 'Switch to dark theme'" @click="toggleTheme" />
        </template>
      </v-tooltip>
      <v-divider vertical class="mx-3 my-4" />
      <v-menu location="bottom end" :offset="8">
        <template #activator="{ props: menuProps }">
          <button v-bind="menuProps" type="button" class="account-chip d-flex align-center ga-2" aria-label="Account menu">
            <v-avatar color="primary" size="34"><span class="text-caption font-weight-bold">{{ initials }}</span></v-avatar>
            <span class="d-none d-md-flex flex-column text-left" style="line-height: 1.2">
              <span class="text-body-2 font-weight-semibold">{{ user?.name }}</span>
              <span class="text-caption text-medium-emphasis">{{ user?.role === 'admin' ? 'Administrator' : 'Content manager' }}</span>
            </span>
            <v-icon icon="ri-arrow-down-s-line" size="18" class="text-medium-emphasis" />
          </button>
        </template>
        <v-card min-width="260" rounded="xl" elevation="6">
          <div class="pa-4 d-flex align-center ga-3">
            <v-avatar color="primary" size="44"><span class="font-weight-bold">{{ initials }}</span></v-avatar>
            <div style="min-width: 0">
              <div class="font-weight-semibold text-truncate">{{ user?.name }}</div>
              <div class="text-caption text-medium-emphasis text-truncate">{{ user?.email }}</div>
            </div>
          </div>
          <v-divider />
          <v-list density="comfortable" nav class="pa-2">
            <v-list-item :to="{ name: 'studysmart-profile' }" prepend-icon="ri-user-line" title="My profile" rounded="lg" />
            <v-list-item :to="{ name: 'studysmart-profile', query: { tab: 'security' } }" prepend-icon="ri-shield-keyhole-line" title="Password and two-factor" rounded="lg" />
            <v-list-item :to="{ name: 'studysmart-profile', query: { tab: 'devices' } }" prepend-icon="ri-computer-line" title="Signed-in devices" rounded="lg" />
          </v-list>
          <v-divider />
          <v-list density="comfortable" nav class="pa-2">
            <v-list-item prepend-icon="ri-logout-box-r-line" title="Sign out" rounded="lg" class="text-error" @click="logout" />
          </v-list>
        </v-card>
      </v-menu>
    </v-app-bar>

    <!-- Vertical navigation -->
    <v-navigation-drawer v-model="drawer" width="272" class="admin-nav">
      <div class="nav-brand d-flex align-center ga-3 px-5 py-5">
        <img src="/studysmart-logo.svg" alt="StudySmart" height="28" />
        <v-chip size="x-small" color="primary" variant="tonal" class="ml-auto font-weight-semibold">Admin</v-chip>
      </div>
      <v-list v-model:opened="openSections" nav density="comfortable" class="px-3 pb-6" aria-label="Admin navigation" :lines="false">
        <template v-for="section in visibleSections" :key="section.key">
          <v-list-group :value="section.key" fluid>
            <template #activator="{ props: groupProps }">
              <v-list-item v-bind="groupProps" :prepend-icon="section.icon" :title="section.title" rounded="lg" class="nav-group-title" />
            </template>
            <v-list-item
              v-for="item in section.items"
              :key="item.to"
              :to="item.to"
              :title="item.title"
              :prepend-icon="item.icon"
              :active="isActive(item.to)"
              exact
              rounded="lg"
              class="nav-item"
            />
          </v-list-group>
        </template>
      </v-list>
    </v-navigation-drawer>

    <!-- Content -->
    <v-main class="admin-main">
      <div class="admin-content">
        <router-view />
      </div>
      <footer class="admin-footer text-caption text-medium-emphasis">
        © {{ new Date().getFullYear() }} StudySmart · Administration
      </footer>
    </v-main>

    <FeedbackHost />
  </v-layout>
</template>

<style scoped>
.min-width-0 {
  min-width: 0;
}
.admin-topbar {
  background: rgb(var(--v-theme-surface));
}
.account-chip {
  border-radius: 12px;
  padding: 4px 10px 4px 4px;
  border: 1px solid transparent;
  background: transparent;
  cursor: pointer;
  transition: background 0.15s ease, border-color 0.15s ease;
}
.account-chip:hover,
.account-chip:focus-visible {
  background: rgb(var(--v-theme-on-surface), 0.04);
  border-color: rgb(var(--v-theme-on-surface), 0.08);
}
.nav-brand {
  min-height: 64px;
  border-bottom: 1px solid rgb(var(--v-theme-on-surface), 0.06);
}
.nav-group-title :deep(.v-list-item-title) {
  font-weight: 600;
  font-size: 0.82rem;
  letter-spacing: 0.04em;
  text-transform: uppercase;
  color: rgb(var(--v-theme-on-surface), 0.7);
}
.nav-item {
  margin-left: 14px;
  margin-bottom: 2px;
  min-height: 38px;
}
.admin-main {
  background: rgb(var(--v-theme-background));
}
.admin-content {
  max-width: 1280px;
  margin: 0 auto;
  padding: 28px 32px 8px;
}
.admin-footer {
  max-width: 1280px;
  margin: 0 auto;
  padding: 16px 32px 28px;
}
@media (max-width: 600px) {
  .admin-content {
    padding: 20px 16px 8px;
  }
  .admin-footer {
    padding: 12px 16px 24px;
  }
}
</style>
