<script setup lang="ts">
import { onMounted, reactive, ref, watch } from 'vue'
import { studySmartAdminApi } from '../api/studySmartAdminApi'
import { errorMessage } from '../api/client'
import type { InboundRow } from '../api/types'
import { useFeedback } from '../composables/useFeedback'

/** Inbox for messages from the public site: contact enquiries and job applications. */
const { notify, confirm } = useFeedback()
const rows = ref<InboundRow[]>([])
const counts = ref<Record<string, number>>({ new: 0, read: 0, replied: 0, archived: 0 })
const kind = ref<'' | 'enquiry' | 'career_application'>('')
const status = ref<'' | 'new' | 'read' | 'replied' | 'archived'>('')
const loading = ref(false)
const error = ref('')

const viewing = ref<InboundRow | null>(null)
const note = ref('')
const savingNote = ref(false)

const kinds = [
  { value: '', label: 'All' },
  { value: 'enquiry', label: 'Enquiries' },
  { value: 'career_application', label: 'Job applications' },
]
const statuses = ['new', 'read', 'replied', 'archived'] as const
const statusColor: Record<string, string> = { new: 'primary', read: 'secondary', replied: 'success', archived: 'default' }

const load = async () => {
  loading.value = true
  error.value = ''
  try {
    const res = await studySmartAdminApi.messages({ kind: kind.value || undefined, status: status.value || undefined })
    rows.value = res.data.data
    counts.value = res.counts
  } catch (e) {
    error.value = errorMessage(e)
  } finally {
    loading.value = false
  }
}

const open = async (m: InboundRow) => {
  viewing.value = m
  note.value = m.admin_note ?? ''
  if (m.status === 'new') await setStatus(m, 'read', false)
}

const setStatus = async (m: InboundRow, value: InboundRow['status'], announce = true) => {
  try {
    const res = await studySmartAdminApi.updateMessage(m.id, { status: value })
    Object.assign(m, res.data)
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

const label = (k: InboundRow['kind']) => (k === 'enquiry' ? 'Enquiry' : 'Job application')

watch([kind, status], load)
onMounted(load)
</script>

<template>
  <div>
    <div class="d-flex align-center flex-wrap ga-3 mb-4">
      <div>
        <h1 class="text-h5">Messages</h1>
        <div class="text-body-2 text-medium-emphasis">
          {{ counts.new }} new · {{ counts.read }} read · {{ counts.replied }} replied
        </div>
      </div>
      <v-spacer />
      <v-btn-toggle v-model="kind" mandatory density="comfortable" variant="outlined" divided>
        <v-btn v-for="k in kinds" :key="k.value" :value="k.value" size="small">{{ k.label }}</v-btn>
      </v-btn-toggle>
    </div>

    <div class="d-flex flex-wrap ga-2 mb-4" role="group" aria-label="Filter by status">
      <v-chip :variant="status === '' ? 'flat' : 'outlined'" :color="status === '' ? 'primary' : undefined" @click="status = ''">All statuses</v-chip>
      <v-chip v-for="s in statuses" :key="s" :variant="status === s ? 'flat' : 'outlined'" :color="status === s ? statusColor[s] : undefined" @click="status = s">
        {{ s }} ({{ counts[s] ?? 0 }})
      </v-chip>
    </div>

    <v-alert v-if="error" type="error" variant="tonal" class="mb-4" closable @click:close="error = ''">{{ error }}</v-alert>

    <v-card rounded="lg" variant="outlined">
      <v-table density="comfortable">
        <thead>
          <tr><th>Received</th><th>From</th><th>Type</th><th>Subject</th><th>Status</th><th class="text-right" /></tr>
        </thead>
        <tbody>
          <tr v-for="m in rows" :key="m.id" :class="{ 'font-weight-bold': m.status === 'new' }">
            <td class="text-no-wrap">{{ new Date(m.created_at).toLocaleString() }}</td>
            <td>
              <div>{{ m.name }}</div>
              <div class="text-caption text-medium-emphasis">{{ m.email }}</div>
            </td>
            <td>{{ label(m.kind) }}</td>
            <td class="text-truncate" style="max-width: 320px">{{ m.subject ?? m.message }}</td>
            <td><v-chip size="small" :color="statusColor[m.status]" variant="tonal">{{ m.status }}</v-chip></td>
            <td class="text-right text-no-wrap">
              <v-btn variant="text" size="small" @click="open(m)">Open</v-btn>
              <v-btn icon="ri-delete-bin-line" variant="text" size="small" color="error" :aria-label="`Delete message from ${m.name}`" @click="remove(m)" />
            </td>
          </tr>
          <tr v-if="!loading && rows.length === 0">
            <td colspan="6" class="text-medium-emphasis pa-6 text-center">No messages here.</td>
          </tr>
        </tbody>
      </v-table>
    </v-card>

    <v-dialog :model-value="viewing !== null" max-width="680" scrollable @update:model-value="(v: boolean) => !v && (viewing = null)">
      <v-card v-if="viewing" rounded="lg">
        <v-card-title class="pa-4">{{ viewing.subject ?? label(viewing.kind) }}</v-card-title>
        <v-card-subtitle class="px-4 pb-2">
          {{ viewing.name }} · <a :href="`mailto:${viewing.email}`">{{ viewing.email }}</a>
          <span v-if="viewing.phone"> · {{ viewing.phone }}</span>
        </v-card-subtitle>
        <v-card-text>
          <div class="text-body-1 mb-4" style="white-space: pre-wrap">{{ viewing.message }}</div>
          <v-btn v-if="viewing.attachment_url" :href="viewing.attachment_url" target="_blank" rel="noopener" variant="tonal" prepend-icon="ri-attachment-2" class="mb-4">Open attachment</v-btn>

          <div class="text-overline mb-1">Status</div>
          <v-btn-toggle :model-value="viewing.status" mandatory density="comfortable" variant="outlined" divided class="mb-4" @update:model-value="(v: InboundRow['status']) => setStatus(viewing!, v)">
            <v-btn v-for="s in statuses" :key="s" :value="s" size="small">{{ s }}</v-btn>
          </v-btn-toggle>

          <v-textarea v-model="note" label="Internal note (only staff see this)" rows="3" auto-grow />
          <v-btn variant="text" :loading="savingNote" @click="saveNote">Save note</v-btn>
        </v-card-text>
        <v-card-actions class="pa-4">
          <v-btn variant="text" color="error" prepend-icon="ri-delete-bin-line" @click="remove(viewing)">Delete</v-btn>
          <v-spacer />
          <v-btn variant="text" @click="viewing = null">Close</v-btn>
          <v-btn color="primary" :href="`mailto:${viewing.email}?subject=Re: ${encodeURIComponent(viewing.subject ?? 'your message')}`">Reply by email</v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>
  </div>
</template>
