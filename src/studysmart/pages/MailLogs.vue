<script setup lang="ts">
import { onMounted, ref, watch } from 'vue'
import { studySmartAdminApi } from '../api/studySmartAdminApi'
import { errorMessage } from '../api/client'
import type { MailLogRow } from '../api/types'

const rows = ref<MailLogRow[]>([])
const status = ref<string | null>(null)
const error = ref('')
const loading = ref(false)
const colour: Record<string, string> = { queued: 'default', sent: 'success', failed: 'error' }

const load = async () => {
  loading.value = true
  error.value = ''
  try {
    rows.value = (await studySmartAdminApi.mailLogs(status.value ?? undefined)).data
  } catch (e) {
    error.value = errorMessage(e)
  } finally {
    loading.value = false
  }
}

onMounted(load)
watch(status, load)
</script>

<template>
  <div>
    <div class="d-flex flex-wrap align-center mb-4 ga-2">
      <h1 class="text-h5">Mail log</h1>
      <v-spacer />
      <v-btn-toggle v-model="status" mandatory density="comfortable" variant="outlined">
        <v-btn :value="null">All</v-btn>
        <v-btn value="queued">Queued</v-btn>
        <v-btn value="sent">Sent</v-btn>
        <v-btn value="failed">Failed</v-btn>
      </v-btn-toggle>
    </div>
    <p class="text-body-2 text-medium-emphasis mb-4">Every transactional email, with its delivery status. Failed sends are retried automatically before being marked failed.</p>
    <v-alert v-if="error" type="error" variant="tonal" class="mb-4">{{ error }}</v-alert>
    <v-card rounded="lg" variant="outlined">
      <v-table density="comfortable" :height="undefined">
        <thead><tr><th>When</th><th>Template</th><th>Recipient</th><th>Status</th><th class="text-right">Attempts</th><th>Error</th></tr></thead>
        <tbody>
          <tr v-for="r in rows" :key="r.id">
            <td class="text-no-wrap">{{ new Date(r.created_at).toLocaleString() }}</td>
            <td><code>{{ r.template_key }}</code></td>
            <td>{{ r.recipient }}</td>
            <td><v-chip size="small" variant="tonal" :color="colour[r.status]">{{ r.status }}</v-chip></td>
            <td class="text-right">{{ r.attempts }}</td>
            <td class="text-body-2">{{ r.error ?? '' }}</td>
          </tr>
          <tr v-if="!loading && rows.length === 0"><td colspan="6" class="text-medium-emphasis">No emails in this view.</td></tr>
        </tbody>
      </v-table>
    </v-card>
  </div>
</template>
