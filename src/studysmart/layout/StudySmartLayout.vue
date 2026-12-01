<script setup lang="ts">
import { computed, ref } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { useTheme } from 'vuetify'
import { studySmartAdminApi } from '../api/studySmartAdminApi'
import { studySmartSession } from '../api/client'
import FeedbackHost from '../components/FeedbackHost.vue'

const router = useRouter()
const route = useRoute()
const theme = useTheme()
const drawer = ref(true)
const user = computed(() => studySmartSession.getUser())
const isDark = computed(() => theme.global.name.value === 'dark')

// Remember the chosen theme for this browser.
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
    // Private browsing: the choice lasts for this visit only.
  }
}

interface NavItem { title: string; to: string; icon: string; permission?: string }
interface NavGroup { title: string; items: NavItem[] }

/** Sidebar, grouped like the consultancy admin. Items the signed-in user cannot use are hidden. */
const groups: NavGroup[] = [
  { title: 'Overview', items: [{ title: 'Overview', to: '/studysmart', icon: 'ri-dashboard-line' }] },
  {
    title: 'Learning',
    items: [
      { title: 'Subjects', to: '/studysmart/subjects', icon: 'ri-book-open-line' },
      { title: 'Algorithm configuration', to: '/studysmart/algorithm', icon: 'ri-settings-3-line', permission: 'studysmart.settings.manage' },
      { title: 'Relevance judging', to: '/studysmart/relevance', icon: 'ri-scales-3-line', permission: 'studysmart.content.manage' },
      { title: 'Evaluation', to: '/studysmart/evaluation', icon: 'ri-flask-line', permission: 'studysmart.settings.manage' },
    ],
  },
  {
    title: 'People',
    items: [
      { title: 'Students', to: '/studysmart/students', icon: 'ri-group-line', permission: 'studysmart.users.manage' },
      { title: 'Staff and roles', to: '/studysmart/staff', icon: 'ri-team-line', permission: 'studysmart.users.manage' },
      { title: 'Messages', to: '/studysmart/messages', icon: 'ri-inbox-line' },
      { title: 'Audit log', to: '/studysmart/audit', icon: 'ri-history-line', permission: 'studysmart.audit.view' },
      { title: 'Mail log', to: '/studysmart/mail-log', icon: 'ri-mail-send-line' },
    ],
  },
  {
    title: 'Blog and news',
    items: [
      { title: 'Blog posts', to: '/studysmart/content/blog_post', icon: 'ri-article-line' },
      { title: 'Blog categories', to: '/studysmart/content/blog_category', icon: 'ri-price-tag-3-line' },
      { title: 'News and updates', to: '/studysmart/content/news_update', icon: 'ri-newspaper-line' },
      { title: 'Notices', to: '/studysmart/content/notice', icon: 'ri-notification-2-line' },
    ],
  },
  {
    title: 'Media',
    items: [
      { title: 'Media library', to: '/studysmart/media', icon: 'ri-image-line' },
      { title: 'Downloads', to: '/studysmart/content/download', icon: 'ri-download-cloud-2-line' },
      { title: 'Galleries', to: '/studysmart/content/album', icon: 'ri-gallery-line' },
      { title: 'Gallery images', to: '/studysmart/content/album_image', icon: 'ri-image-2-line' },
    ],
  },
  {
    title: 'Site content',
    items: [
      { title: 'Sliders', to: '/studysmart/content/slider', icon: 'ri-slideshow-line' },
      { title: 'Popups', to: '/studysmart/content/popup', icon: 'ri-chat-1-line' },
      { title: 'Menu items', to: '/studysmart/content/menu_item', icon: 'ri-menu-line' },
      { title: 'Team', to: '/studysmart/content/team_member', icon: 'ri-user-star-line' },
      { title: 'Our services', to: '/studysmart/content/service', icon: 'ri-service-line' },
      { title: 'Certifications', to: '/studysmart/content/certification', icon: 'ri-award-line' },
      { title: 'CMS pages', to: '/studysmart/cms', icon: 'ri-file-text-line' },
      { title: 'FAQs', to: '/studysmart/faqs', icon: 'ri-question-answer-line' },
      { title: 'Testimonials', to: '/studysmart/testimonials', icon: 'ri-chat-quote-line' },
    ],
  },
  {
    title: 'Careers',
    items: [{ title: 'Vacancies', to: '/studysmart/content/vacancy', icon: 'ri-briefcase-line' }],
  },
  {
    title: 'Site',
    items: [
      { title: 'Site settings', to: '/studysmart/settings', icon: 'ri-settings-4-line' },
      { title: 'Email templates', to: '/studysmart/emails', icon: 'ri-mail-line' },
    ],
  },
]

const can = (permission?: string) => !permission || (user.value?.permissions ?? []).includes(permission)
const visibleGroups = computed(() =>
  groups
    .map(g => ({ ...g, items: g.items.filter(i => can(i.permission)) }))
    .filter(g => g.items.length > 0),
)

const pageTitle = computed(() => (route.meta.title as string) || 'StudySmart')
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
  <v-layout>
    <v-app-bar flat border class="px-2">
      <v-app-bar-nav-icon aria-label="Open navigation menu" @click="drawer = !drawer" />
      <div class="d-flex align-center ml-1">
        <img src="/studysmart-logo.svg" alt="StudySmart" height="30" class="mr-3 d-none d-sm-inline" />
        <span class="text-subtitle-1 font-weight-medium">{{ pageTitle }}</span>
      </div>
      <v-spacer />
      <v-btn
        :icon="isDark ? 'ri-sun-line' : 'ri-moon-line'"
        variant="text"
        :aria-label="isDark ? 'Switch to light theme' : 'Switch to dark theme'"
        @click="toggleTheme"
      />
      <v-menu location="bottom end">
        <template #activator="{ props: menuProps }">
          <v-btn v-bind="menuProps" variant="text" class="ml-1 px-2" aria-label="Account menu">
            <v-avatar color="primary" size="32" class="mr-2"><span class="text-caption">{{ initials }}</span></v-avatar>
            <span class="text-body-2 d-none d-md-inline">{{ user?.name }}</span>
            <v-icon icon="ri-arrow-down-s-line" size="18" class="ml-1" />
          </v-btn>
        </template>
        <v-card min-width="240" rounded="lg">
          <v-card-item>
            <v-card-title class="text-body-1">{{ user?.name }}</v-card-title>
            <v-card-subtitle>{{ user?.email }}</v-card-subtitle>
          </v-card-item>
          <v-divider />
          <v-list density="compact" nav>
            <v-list-item :to="{ name: 'studysmart-profile' }" prepend-icon="ri-user-line" title="Profile" />
            <v-list-item :to="{ name: 'studysmart-profile', query: { tab: 'security' } }" prepend-icon="ri-shield-keyhole-line" title="Password and two-factor" />
            <v-list-item :to="{ name: 'studysmart-profile', query: { tab: 'devices' } }" prepend-icon="ri-computer-line" title="Signed-in devices" />
            <v-divider class="my-1" />
            <v-list-item prepend-icon="ri-logout-box-r-line" title="Sign out" @click="logout" />
          </v-list>
        </v-card>
      </v-menu>
    </v-app-bar>

    <v-navigation-drawer v-model="drawer" width="268">
      <v-list nav density="comfortable" aria-label="Main navigation">
        <template v-for="group in visibleGroups" :key="group.title">
          <v-list-subheader class="text-overline">{{ group.title }}</v-list-subheader>
          <v-list-item
            v-for="item in group.items"
            :key="item.to"
            :to="item.to"
            :prepend-icon="item.icon"
            :title="item.title"
            exact
            rounded="lg"
            density="compact"
          />
        </template>
        <v-list-subheader class="text-overline">Account</v-list-subheader>
        <v-list-item :to="{ name: 'studysmart-profile' }" prepend-icon="ri-user-settings-line" title="Profile and security" rounded="lg" density="compact" />
      </v-list>
    </v-navigation-drawer>

    <v-main>
      <v-container fluid class="pa-4 pa-md-6">
        <router-view />
      </v-container>
    </v-main>

    <FeedbackHost />
  </v-layout>
</template>
