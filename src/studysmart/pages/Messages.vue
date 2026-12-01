<script setup lang="ts">
import { computed, onMounted, reactive, ref, watch } from 'vue'
import { studySmartAdminApi } from '../api/studySmartAdminApi'
import { errorMessage } from '../api/client'
import type { InboundRow } from '../api/types'
import type { DataHeader } from '@/components/DataTable.vue'
import { useFeedback } from '../composables/useFeedback'

/** Inbox: enquiries and job applications. Filter panel, shared table, and a dialog to read, reply and note. */
const { notify, confirm } = useFeedback()
const rows = ref<InboundRow[]>([])
const counts = ref<Record<string, number>>({ new: 0, read: 0, replied: 0, archived: 0 })
const loading = ref(false)
const filter = reactive({ kind: null as string | null, status: null as string | null, q: '' })

const viewing = ref<InboundRow | null>(null)
const note = ref('')
const savingNote = ref(false)

const statuses = ['new', 'read', 'replied', 'archived'] as const
const statusColor: Record<string, string> = { new: 'primary', read: 'secondary', replied: 'success', archived: 'default' }
const label = (k: InboundRow['kind']) => (k === 'enquiry' ? 'Enquiry' : 'Job application')

const headers: DataHeader[] = [
  { key: 'created_at', title: 'Received', sortable: true, width: '170px' },
  { key: 'name', title: 'From', sortable: true },
  { key: 'kind', title: 'Type', sortable: true },
  { key: 'subject', title: 'Subject' },
  { key: 'status', title: 'Status', sortable: true, width: '120px' },
  { key: 'actions', title: '', align: 'end', width: '120px' },
]

const load = async () => {
  loading.value = true
  try {
    const res = await studySmartAdminApi.messages({ kind: filter.kind ?? undefined, status: filter.status ?? undefined })
    rows.value = res.data.data
    counts.value = res.counts
  } catch (e) {
    notify(errorMessage(e), 'error')
  } finally {
    loading.value = false
  }
}

/** Filtered by the search box, shaped for the shared table. */
const items = computed(() => rows.value
  .filter(m => !filter.q || `${m.name} ${m.email} ${m.subject ?? ''}`.toLowerCase().includes(filter.q.toLowerCase()))
  .map(m => ({
    id: m.id,
    created_at: new Date(m.created_at).toLocaleString(),
    name: `${m.name} · ${m.email}`,
    kind: label(m.kind),
    subject: m.subject ?? m.message.slice(0, 80),
    status: m.status,
    actions: '',
    raw: m,
  })))

const open = async (m: InboundRow) => {
  viewing.value = m
  note.value = m.admin_note ?? ''
  if (m.status === 'new') await setStatus(m, 'read', false)
}

const setStatus = async (m: InboundRow, value: InboundRow['status'], announce = true) => {
  try {
    const res = await studySmartAdminApi.updateMessage(m.id, { status: value })
    Object.assign(m, res.data)
    if (viewing.value?.id === m.id) viewing.value = res.data
    if (announce) notify(`Marked as ${value}.`)
    await load()
  } catch (e) {
    notify(errorMessage(e), 'error')
  }
}

const saveNote = async () => {
  if (!viewing.value) return
  savingNote.value = true
  try {
    const res = await studySmartAdminApi.updateMessage(viewing.value.id, { admin_note: note.value || null })
    viewing.value = res.data
    notify('Note saved.')
  } catch (e) {
    notify(errorMessage(e), 'error')
  } finally {
    savingNote.value = false
  }
}

const remove = async (m: InboundRow) => {
  const ok = await confirm({ title: 'Delete this message?', text: `From ${m.name} <${m.email}>. This cannot be undone.`, confirmText: 'Delete' })
  if (!ok) return
  try {
    await studySmartAdminApi.deleteMessage(m.id)
    if (viewing.value?.id === m.id) viewing.value = null
    notify('Message deleted.')
    await load()
  } catch (e) {
    notify(errorMessage(e), 'error')
  }
}

const reset = () => { filter.kind = null; filter.status = null; filter.q = '' }
watch(() => [filter.kind, filter.status], load)
onMounted(load)
</script>

<template>
  <div>
    <div class="d-flex flex-wrap align-center ga-3 mb-2">
      <div>
        <h1 class="text-h5 font-weight-bold">Messages</h1>
        <p class="text-body-2 text-medium-emphasis mb-0">{{ counts.new }} new · {{ counts.read }} read · {{ counts.replied }} replied</p>
      </div>
    </div>

    <v-card rounded="xl" variant="flat" border class="mt-5">
      <div class="pa-4">
        <SearchFilterPanel>
          <v-row dense class="pt-2">
            <v-col cols="12" md="4">
              <v-text-field v-model="filter.q" label="Search name, email or subject" clearable variant="outlined" density="comfortable" prepend-inner-icon="ri-search-line" />
            </v-col>
            <v-col cols="12" sm="6" md="3">
              <v-select
                v-model="filter.kind"
                :items="[{ title: 'All types', value: null }, { title: 'Enquiries', value: 'enquiry' }, { title: 'Job applications', value: 'career_application' }]"
                label="Type"
                variant="outlined"
                density="comfortable"
              />
            </v-col>
            <v-col cols="12" sm="6" md="3">
              <v-select
                v-model="filter.status"
                :items="[{ title: 'All statuses', value: null }, ...statuses.map(s => ({ title: `${s} (${counts[s] ?? 0})`, value: s }))]"
                label="Status"
                variant="outlined"
                density="comfortable"
              />
            </v-col>
            <v-col cols="12" md="2" class="d-flex align-center">
              <v-btn variant="text" class="text-none" block @click="reset">Reset</v-btn>
            </v-col>
          </v-row>
        </SearchFilterPanel>
      </div>

      <DataTable :headers="headers" :items="items" :loading="loading" empty-text="No messages match these filters">
        <template #cell.name="{ value }">
          <span class="font-weight-medium">{{ String(value).split(' · ')[0] }}</span>
          <div class="text-caption text-medium-emphasis">{{ String(value).split(' · ')[1] }}</div>
        </template>
        <template #cell.status="{ value }">
          <v-chip size="small" variant="tonal" :color="statusColor[String(value)]" class="text-capitalize">{{ value }}</v-chip>
        </template>
        <template #cell.actions="{ item }">
          <div class="d-flex justify-end ga-1">
            <v-btn size="small" variant="tonal" color="primary" class="text-none" @click="open(item.raw as InboundRow)">Open</v-btn>
            <v-btn icon="ri-delete-bin-line" size="small" variant="text" color="error" :aria-label="`Delete message from ${(item.raw as InboundRow).name}`" @click="remove(item.raw as InboundRow)" />
          </div>
        </template>
      </DataTable>
    </v-card>

    <v-dialog :model-value="viewing !== null" max-width="680" scrollable @update:model-value="(v: boolean) => !v && (viewing = null)">
      <v-card v-if="viewing" rounded="xl">
        <v-card-item class="pa-5">
          <v-card-title class="font-weight-bold">{{ viewing.subject ?? label(viewing.kind) }}</v-card-title>
          <v-card-subtitle>
            {{ viewing.name }} · <a :href="`mailto:${viewing.email}`">{{ viewing.email }}</a>
            <span v-if="viewing.phone"> · {{ viewing.phone }}</span>
          </v-card-subtitle>
        </v-card-item>
        <v-divider />
        <v-card-text class="pa-5">
          <div class="text-body-1 mb-4 message-body">{{ viewing.message }}</div>
          <v-btn v-if="viewing.attachment_url" :href="viewing.attachment_url" target="_blank" rel="noopener" variant="tonal" prepend-icon="ri-attachment-2" class="mb-5 text-none">Open attachment</v-btn>

          <div class="text-overline mb-2">Status</div>
          <v-btn-toggle :model-value="viewing.status" mandatory density="comfortable" variant="outlined" divided class="mb-5" @update:model-value="(v: InboundRow['status']) => viewing && setStatus(viewing, v)">
            <v-btn v-for="s in statuses" :key="s" :value="s" size="small" class="text-capitalize">{{ s }}</v-btn>
          </v-btn-toggle>

          <v-textarea v-model="note" label="Internal note (only staff see this)" rows="3" auto-grow variant="outlined" />
          <v-btn variant="text" class="text-none" :loading="savingNote" @click="saveNote">Save note</v-btn>
        </v-card-text>
        <v-card-actions class="pa-4">
          <v-btn variant="text" color="error" class="text-none" prepend-icon="ri-delete-bin-line" @click="remove(viewing)">Delete</v-btn>
          <v-spacer />
          <v-btn variant="text" class="text-none" @click="viewing = null">Close</v-btn>
          <v-btn color="primary" class="text-none" :href="`mailto:${viewing.email}?subject=Re: ${encodeURIComponent(viewing.subject ?? 'your message')}`">Reply by email</v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>
  </div>
</template>

<style scoped>
.message-body {
  white-space: pre-wrap;
  line-height: 1.7;
}
</style>
