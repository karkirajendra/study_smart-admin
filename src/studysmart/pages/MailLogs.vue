<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue'
import { studySmartAdminApi } from '../api/studySmartAdminApi'
import { errorMessage } from '../api/client'
import type { MailLogRow } from '../api/types'
import type { DataHeader } from '@/components/DataTable.vue'
import { useFeedback } from '../composables/useFeedback'

/** Mail log: filter panel (status, template, recipient) and the shared table. Failed rows show their error. */
const { notify } = useFeedback()
const rows = ref<MailLogRow[]>([])
const loading = ref(false)
const filter = reactive({ status: null as string | null, template: null as string | null, q: '' })
const statusColour: Record<string, string> = { queued: 'default', sent: 'success', failed: 'error' }

const headers: DataHeader[] = [
  { key: 'created_at', title: 'When', sortable: true, width: '170px' },
  { key: 'template_key', title: 'Email', sortable: true },
  { key: 'recipient', title: 'Recipient', sortable: true },
  { key: 'status', title: 'Status', sortable: true, width: '120px' },
  { key: 'attempts', title: 'Attempts', align: 'end', width: '100px' },
  { key: 'error', title: 'Error' },
]

const load = async () => {
  loading.value = true
  try {
    rows.value = (await studySmartAdminApi.mailLogs(filter.status ?? undefined)).data
  } catch (e) {
    notify(errorMessage(e), 'error')
  } finally {
    loading.value = false
  }
}

const templates = computed(() => [...new Set(rows.value.map(r => r.template_key))].sort())

/** Rows after the template and recipient filters (status is applied on the server). */
const filtered = computed(() => rows.value
  .filter(r => !filter.template || r.template_key === filter.template)
  .filter(r => !filter.q || r.recipient.toLowerCase().includes(filter.q.toLowerCase()))
  .map(r => ({
    id: r.id,
    created_at: new Date(r.created_at).toLocaleString(),
    template_key: r.template_key,
    recipient: r.recipient,
    status: r.status,
    attempts: r.attempts,
    error: r.error ?? '—',
  })))

const applyStatus = (value: string | null) => { filter.status = value; load() }
const reset = () => { filter.template = null; filter.q = ''; applyStatus(null) }

onMounted(load)
</script>

<template>
  <div>
    <div class="d-flex flex-wrap align-center ga-3 mb-2">
      <div>
        <h1 class="text-h5 font-weight-bold">Mail log</h1>
        <p class="text-body-2 text-medium-emphasis mb-0">Every email the system has queued or sent. Failed emails show the reason.</p>
      </div>
    </div>

    <v-card rounded="xl" variant="flat" border class="mt-5">
      <div class="pa-4">
        <SearchFilterPanel>
          <v-row dense class="pt-2">
            <v-col cols="12" md="3">
              <v-select
                :model-value="filter.status"
                :items="[{ title: 'All statuses', value: null }, { title: 'Queued', value: 'queued' }, { title: 'Sent', value: 'sent' }, { title: 'Failed', value: 'failed' }]"
                label="Status"
                variant="outlined"
                density="comfortable"
                @update:model-value="(v: string | null) => applyStatus(v)"
              />
            </v-col>
            <v-col cols="12" md="3">
              <v-select v-model="filter.template" :items="templates" label="Email type" clearable variant="outlined" density="comfortable" />
            </v-col>
            <v-col cols="12" md="4">
              <v-text-field v-model="filter.q" label="Recipient" placeholder="Search by email address" clearable variant="outlined" density="comfortable" prepend-inner-icon="ri-search-line" />
            </v-col>
            <v-col cols="12" md="2" class="d-flex align-center ga-2">
              <v-btn variant="text" class="text-none" block @click="reset">Reset</v-btn>
            </v-col>
          </v-row>
        </SearchFilterPanel>
      </div>

      <DataTable :headers="headers" :items="filtered" :loading="loading" empty-text="No emails match these filters">
        <template #cell.status="{ value }">
          <v-chip size="small" :color="statusColour[String(value)]" variant="tonal" class="text-capitalize">{{ value }}</v-chip>
        </template>
        <template #cell.error="{ value }">
          <span :class="value === '—' ? 'text-medium-emphasis' : 'text-error'">{{ value }}</span>
        </template>
      </DataTable>
    </v-card>
  </div>
</template>
