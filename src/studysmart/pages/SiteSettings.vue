<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { studySmartAdminApi } from '../api/studySmartAdminApi'
import { errorMessage } from '../api/client'
import type { SiteSettingRow } from '../api/types'

const rows = ref<SiteSettingRow[]>([])
const values = ref<Record<string, string>>({})
const error = ref('')
const notice = ref('')
const saving = ref(false)

const groups = computed(() => {
  const map = new Map<string, SiteSettingRow[]>()
  rows.value.forEach(r => map.set(r.group, [...(map.get(r.group) ?? []), r]))

  return [...map.entries()]
})
const groupTitle: Record<string, string> = { general: 'General', landing: 'Landing page', seo: 'Search and sharing' }

const load = async () => {
  try {
    rows.value = (await studySmartAdminApi.siteSettings()).data
    values.value = Object.fromEntries(rows.value.map(r => [r.key, r.value ?? '']))
  } catch (e) {
    error.value = errorMessage(e)
  }
}

const save = async () => {
  saving.value = true
  error.value = ''
  notice.value = ''
  try {
    rows.value = (await studySmartAdminApi.saveSiteSettings({ ...values.value })).data
    notice.value = 'Settings saved. The public site uses them straight away.'
  } catch (e) {
    error.value = errorMessage(e)
  } finally {
    saving.value = false
  }
}

onMounted(load)
</script>

<template>
  <div>
    <h1 class="text-h5 mb-1">Site settings</h1>
    <p class="text-body-2 text-medium-emphasis mb-4">The name, contact details, landing-page copy, footer and search description. Feature lines use <code>Title | description</code> on each line.</p>
    <v-alert v-if="error" type="error" variant="tonal" class="mb-4" closable @click:close="error = ''">{{ error }}</v-alert>
    <v-alert v-if="notice" type="success" variant="tonal" class="mb-4" closable @click:close="notice = ''">{{ notice }}</v-alert>

    <v-form @submit.prevent="save">
      <v-card v-for="[group, items] in groups" :key="group" rounded="lg" variant="outlined" class="pa-4 mb-4">
        <v-card-title class="px-0">{{ groupTitle[group] ?? group }}</v-card-title>
        <template v-for="item in items" :key="item.key">
          <v-textarea v-if="item.type !== 'text'" v-model="values[item.key]" :label="item.label" rows="4" auto-grow class="mb-2" />
          <v-text-field v-else v-model="values[item.key]" :label="item.label" class="mb-2" />
        </template>
      </v-card>
      <v-btn type="submit" color="primary" size="large" :loading="saving">Save settings</v-btn>
    </v-form>
  </div>
</template>
