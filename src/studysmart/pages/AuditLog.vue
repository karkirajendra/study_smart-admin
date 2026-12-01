<script setup lang="ts">
import { onMounted, reactive, ref, watch } from 'vue'
import { studySmartAdminApi } from '../api/studySmartAdminApi'
import { errorMessage } from '../api/client'
import type { AuditRow } from '../api/types'
import type { DataHeader } from '@/components/DataTable.vue'
import { useFeedback } from '../composables/useFeedback'

/** Audit log: the filter panel, then the shared table (server paging). Changes open in a dialog. */
const { notify } = useFeedback()
const rows = ref<AuditRow[]>([])
const total = ref(0)
const page = ref(1)
const pageSize = ref(10)
const loading = ref(false)
const applied = reactive({ action: '', from: '', to: '' })
const draft = reactive({ action: '', from: '', to: '' })
const detail = ref<AuditRow | null>(null)

const headers: DataHeader[] = [
  { key: 'created_at', title: 'When', width: '170px' },
  { key: 'who', title: 'Who' },
  { key: 'action', title: 'Action' },
  { key: 'what', title: 'What' },
  { key: 'ip', title: 'From' },
  { key: 'actions', title: '', align: 'end', width: '90px' },
]

const load = async () => {
  loading.value = true
  try {
    const res = await studySmartAdminApi.auditLogs({
      page: page.value,
      per_page: String(pageSize.value),
      action: applied.action || undefined,
      from: applied.from || undefined,
      to: applied.to || undefined,
    })
    rows.value = res.data
    total.value = res.total
  } catch (e) {
    notify(errorMessage(e), 'error')
  } finally {
    loading.value = false
  }
}

/** Table rows, shaped for the shared table. */
const tableItems = () => rows.value.map(r => ({
  id: r.id,
  created_at: new Date(r.created_at).toLocaleString(),
  who: r.actor?.name ?? 'System',
  action: r.action,
  what: r.subject_type ? `${r.subject_type} #${r.subject_key}` : 'Settings',
  ip: r.ip ?? '—',
  actions: '',
  raw: r,
}))

const search = () => { Object.assign(applied, draft); page.value = 1; load() }
const reset = () => { Object.assign(draft, { action: '', from: '', to: '' }); search() }
const changeList = (r: AuditRow) => (r.changes ? Object.entries(r.changes) : [])

onMounted(load)
watch(page, load)
watch(pageSize, () => { page.value = 1; load() })
</script>

<template>
  <div>
    <div class="d-flex flex-wrap align-center ga-3 mb-2">
      <div>
        <h1 class="text-h5 font-weight-bold">Audit log</h1>
        <p class="text-body-2 text-medium-emphasis mb-0">Every administrative change, who made it and from where. Passwords and authenticator secrets are never recorded.</p>
      </div>
    </div>

    <v-card rounded="xl" variant="flat" border class="mt-5">
      <div class="pa-4">
        <SearchFilterPanel>
          <v-row dense class="pt-2">
            <v-col cols="12" md="4">
              <v-text-field v-model="draft.action" label="Action starts with" placeholder="e.g. user." clearable variant="outlined" density="comfortable" prepend-inner-icon="ri-search-line" @keyup.enter="search" />
            </v-col>
            <v-col cols="12" sm="6" md="3">
              <AppDatePicker v-model="draft.from" label="From" :config="{ dateFormat: 'Y-m-d', altInput: true, altFormat: 'd M Y' }" clearable />
            </v-col>
            <v-col cols="12" sm="6" md="3">
              <AppDatePicker v-model="draft.to" label="To" :config="{ dateFormat: 'Y-m-d', altInput: true, altFormat: 'd M Y' }" clearable />
            </v-col>
            <v-col cols="12" md="2" class="d-flex align-center ga-2">
              <v-btn color="primary" block class="text-none" prepend-icon="ri-search-line" :loading="loading" @click="search">Search</v-btn>
              <v-btn variant="text" class="text-none" @click="reset">Reset</v-btn>
            </v-col>
          </v-row>
        </SearchFilterPanel>
      </div>

      <DataTable
        :headers="headers"
        :items="tableItems()"
        :total="total"
        :page="page"
        :page-size="pageSize"
        :loading="loading"
        empty-text="No changes match these filters"
        @update:page="(p: number) => (page = p)"
        @update:page-size="(s: number) => (pageSize = s)"
      >
        <template #cell.actions="{ item }">
          <v-btn size="small" variant="tonal" color="primary" class="text-none" @click="detail = item.raw as AuditRow">View</v-btn>
        </template>
        <template #cell.action="{ value }">
          <v-chip size="small" variant="tonal" color="primary" class="font-mono">{{ value }}</v-chip>
        </template>
      </DataTable>
    </v-card>

    <v-dialog :model-value="detail !== null" max-width="640" scrollable @update:model-value="(v: boolean) => !v && (detail = null)">
      <v-card v-if="detail" rounded="xl">
        <v-card-item class="pa-5">
          <v-card-title class="font-weight-bold">{{ detail.action }}</v-card-title>
          <v-card-subtitle>{{ detail.actor?.name ?? 'System' }} · {{ new Date(detail.created_at).toLocaleString() }}</v-card-subtitle>
        </v-card-item>
        <v-divider />
        <v-card-text class="pa-5">
          <div v-if="changeList(detail).length === 0" class="text-body-2 text-medium-emphasis">No field changes were recorded for this action.</div>
          <div v-for="[field, pair] in changeList(detail)" :key="field" class="change-row mb-3 pa-3 rounded-lg">
            <div class="text-caption text-uppercase font-weight-semibold text-medium-emphasis mb-1">{{ field }}</div>
            <div class="d-flex flex-wrap align-center ga-2 text-body-2">
              <span class="text-medium-emphasis text-decoration-line-through">{{ pair[0] ?? '—' }}</span>
              <v-icon icon="ri-arrow-right-line" size="16" />
              <span class="font-weight-medium">{{ pair[1] ?? '—' }}</span>
            </div>
          </div>
        </v-card-text>
        <v-card-actions class="pa-4">
          <v-spacer />
          <v-btn variant="text" class="text-none" @click="detail = null">Close</v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>
  </div>
</template>

<style scoped>
.change-row {
  background: rgb(var(--v-theme-on-surface), 0.03);
  border: 1px solid rgb(var(--v-theme-on-surface), 0.06);
}
.font-mono {
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace !important;
}
</style>
