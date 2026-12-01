<script setup lang="ts">
import { onMounted, reactive, ref, watch } from 'vue'
import { studySmartAdminApi } from '../api/studySmartAdminApi'
import { errorMessage } from '../api/client'
import type { AuditRow } from '../api/types'

const rows = ref<AuditRow[]>([])
const page = ref(1)
const lastPage = ref(1)
const error = ref('')
const loading = ref(false)
const filters = reactive({ action: '', from: '', to: '' })
const expanded = ref<number | null>(null)

const load = async () => {
  loading.value = true
  error.value = ''
  try {
    const res = await studySmartAdminApi.auditLogs({ page: page.value, action: filters.action || undefined, from: filters.from || undefined, to: filters.to || undefined })
    rows.value = res.data
    lastPage.value = res.last_page
  } catch (e) {
    error.value = errorMessage(e)
  } finally {
    loading.value = false
  }
}

const apply = () => { page.value = 1; load() }
const describe = (r: AuditRow) => r.subject_type ? `${r.subject_type} #${r.subject_key}` : 'Settings'
const preview = (changes: AuditRow['changes']) => (changes ? JSON.stringify(changes, null, 2) : '—')

onMounted(load)
watch(page, load)
</script>

<template>
  <div>
    <h1 class="text-h5 mb-1">Audit log</h1>
    <p class="text-body-2 text-medium-emphasis mb-4">Every administrative change, who made it and from where. Passwords and authenticator secrets are never recorded.</p>

    <v-card rounded="lg" variant="outlined" class="pa-4 mb-4">
      <div class="d-flex flex-wrap ga-2">
        <v-text-field v-model="filters.action" label="Action starts with (e.g. user.)" density="compact" hide-details style="min-width: 220px" @keyup.enter="apply" />
        <v-text-field v-model="filters.from" type="date" label="From" density="compact" hide-details style="min-width: 160px" />
        <v-text-field v-model="filters.to" type="date" label="To" density="compact" hide-details style="min-width: 160px" />
        <v-btn color="primary" variant="tonal" @click="apply">Apply</v-btn>
      </div>
    </v-card>

    <v-alert v-if="error" type="error" variant="tonal" class="mb-4">{{ error }}</v-alert>

    <v-card rounded="lg" variant="outlined">
      <v-table density="comfortable">
        <thead><tr><th>When</th><th>Who</th><th>Action</th><th>What</th><th>From</th><th /></tr></thead>
        <tbody>
          <template v-for="r in rows" :key="r.id">
            <tr>
              <td class="text-no-wrap">{{ new Date(r.created_at).toLocaleString() }}</td>
              <td>{{ r.actor?.name ?? 'System' }}</td>
              <td><code>{{ r.action }}</code></td>
              <td>{{ describe(r) }}</td>
              <td class="text-body-2">{{ r.ip ?? '—' }}</td>
              <td class="text-right"><v-btn size="small" variant="text" @click="expanded = expanded === r.id ? null : r.id">{{ expanded === r.id ? 'Hide' : 'Details' }}</v-btn></td>
            </tr>
            <tr v-if="expanded === r.id">
              <td colspan="6"><pre class="text-body-2 pa-3 rounded bg-surface-variant" style="white-space: pre-wrap">{{ preview(r.changes) }}</pre></td>
            </tr>
          </template>
          <tr v-if="!loading && rows.length === 0"><td colspan="6" class="text-medium-emphasis">No entries match these filters.</td></tr>
        </tbody>
      </v-table>
      <div v-if="lastPage > 1" class="d-flex justify-end pa-3"><v-pagination v-model="page" :length="lastPage" :total-visible="5" /></div>
    </v-card>
  </div>
</template>
