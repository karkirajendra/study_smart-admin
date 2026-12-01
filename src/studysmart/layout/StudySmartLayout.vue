<script setup lang="ts">
import { computed, ref } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { studySmartAdminApi } from '../api/studySmartAdminApi'
import { studySmartSession } from '../api/client'

const router = useRouter()
const route = useRoute()
const drawer = ref(true)
const user = computed(() => studySmartSession.getUser())

const items: { title: string; to: string; icon: string; permission?: string }[] = [
  { title: 'Overview', to: '/studysmart', icon: 'ri-dashboard-line' },
  { title: 'Subjects', to: '/studysmart/subjects', icon: 'ri-book-open-line' },
  { title: 'Algorithm configuration', to: '/studysmart/algorithm', icon: 'ri-settings-3-line', permission: 'studysmart.settings.manage' },
  { title: 'Students', to: '/studysmart/students', icon: 'ri-group-line', permission: 'studysmart.users.manage' },
  { title: 'Staff and roles', to: '/studysmart/staff', icon: 'ri-team-line', permission: 'studysmart.users.manage' },
  { title: 'Audit log', to: '/studysmart/audit', icon: 'ri-history-line', permission: 'studysmart.audit.view' },
  { title: 'Email templates', to: '/studysmart/emails', icon: 'ri-mail-line' },
  { title: 'CMS pages', to: '/studysmart/cms', icon: 'ri-article-line' },
  { title: 'Site settings', to: '/studysmart/settings', icon: 'ri-settings-4-line' },
  { title: 'Relevance judging', to: '/studysmart/relevance', icon: 'ri-scales-3-line', permission: 'studysmart.content.manage' },
  { title: 'Mail log', to: '/studysmart/mail-log', icon: 'ri-mail-send-line' },
  { title: 'Evaluation', to: '/studysmart/evaluation', icon: 'ri-flask-line', permission: 'studysmart.settings.manage' },
  { title: 'FAQs', to: '/studysmart/faqs', icon: 'ri-question-answer-line' },
  { title: 'Testimonials', to: '/studysmart/testimonials', icon: 'ri-chat-quote-line' },
]

const can = (permission?: string) => !permission || (user.value?.permissions ?? []).includes(permission)
const visibleItems = computed(() => items.filter(i => can(i.permission)))

const pageTitle = computed(() => (route.meta.title as string) || 'StudySmart')

const logout = async () => {
  try {
    await studySmartAdminApi.logout()
  } catch {
    // Token may already be invalid; clear the local session regardless.
  }
  studySmartSession.clear()
  router.push({ name: 'studysmart-login' })
}
</script>

<template>
  <v-layout>
    <v-app-bar flat border>
      <v-app-bar-nav-icon @click="drawer = !drawer" />
      <v-app-bar-title>StudySmart · {{ pageTitle }}</v-app-bar-title>
      <v-spacer />
      <span class="text-body-2 mr-3 d-none d-sm-inline">{{ user?.name }}</span>
      <v-btn variant="text" prepend-icon="ri-logout-box-r-line" @click="logout">Sign out</v-btn>
    </v-app-bar>

    <v-navigation-drawer v-model="drawer">
      <v-list nav density="comfortable">
        <v-list-item
          v-for="item in visibleItems"
          :key="item.to"
          :to="item.to"
          :prepend-icon="item.icon"
          :title="item.title"
          exact
          rounded="lg"
        />
      </v-list>
    </v-navigation-drawer>

    <v-main>
      <v-container fluid class="pa-4 pa-md-6">
        <router-view />
      </v-container>
    </v-main>
  </v-layout>
</template>
