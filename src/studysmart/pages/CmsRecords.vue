<script setup lang="ts">
import { computed, onMounted, reactive, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { studySmartAdminApi } from '../api/studySmartAdminApi'
import { errorMessage } from '../api/client'
import type { CmsField, CmsRecordRow, CmsTypeDef } from '../api/types'
import { useFeedback } from '../composables/useFeedback'

/** One screen for every CMS type. The fields come from the server's type definitions (config/studysmart_cms.php). */
const route = useRoute()
const { notify, confirm } = useFeedback()

const typeKey = computed(() => String(route.params.type ?? ''))
const types = ref<CmsTypeDef[]>([])
const def = computed(() => types.value.find(t => t.key === typeKey.value) ?? null)
const rows = ref<CmsRecordRow[]>([])
const loading = ref(false)
const error = ref('')
const search = ref('')

const dialog = ref(false)
const saving = ref(false)
const formError = ref('')
const editingId = ref<number | null>(null)
const form = reactive<Record<string, unknown>>({})
const uploading = ref<string | null>(null)

const filtered = computed(() => {
  const q = search.value.trim().toLowerCase()
  if (!q) return rows.value

  return rows.value.filter(r => `${r.title} ${r.summary ?? ''} ${r.slug ?? ''}`.toLowerCase().includes(q))
})

const statusLabel = (r: CmsRecordRow) => (r.is_published ? 'Published' : 'Draft')

const load = async () => {
  loading.value = true
  error.value = ''
  try {
    if (types.value.length === 0) types.value = (await studySmartAdminApi.contentTypes()).data
    rows.value = def.value ? (await studySmartAdminApi.contentRecords(typeKey.value)).data : []
  } catch (e) {
    error.value = errorMessage(e)
  } finally {
    loading.value = false
  }
}

/** Field value as shown in the form. Dotted keys (data.category) are read from the record's data object. */
const readField = (r: CmsRecordRow, field: CmsField): unknown => {
  if (field.key.startsWith('data.')) return r.data?.[field.key.slice(5)] ?? null
  if (field.key === 'published_at' && r.published_at) return r.published_at.slice(0, 16)

  return (r as unknown as Record<string, unknown>)[field.key] ?? null
}

const resetForm = () => {
  for (const key of Object.keys(form)) delete form[key]
  for (const field of def.value?.fields ?? []) {
    form[field.key] = field.type === 'bool' ? true : field.type === 'number' ? 0 : ''
  }
  if (def.value?.slugged) form.slug = ''
}

const open = (r?: CmsRecordRow) => {
  formError.value = ''
  resetForm()
  if (r) {
    editingId.value = r.id
    for (const field of def.value?.fields ?? []) form[field.key] = readField(r, field) ?? (field.type === 'bool' ? false : '')
    if (def.value?.slugged) form.slug = r.slug ?? ''
  } else {
    editingId.value = null
  }
  dialog.value = true
}

/** Form values to the API shape: blank strings become null, data.* fields are nested under "data". */
const payload = () => {
  const out: Record<string, unknown> = {}
  const data: Record<string, unknown> = {}
  for (const field of def.value?.fields ?? []) {
    let value: unknown = form[field.key]
    if (value === '') value = null
    if (field.type === 'number' && value !== null) value = Number(value)
    if (field.key.startsWith('data.')) data[field.key.slice(5)] = value
    else out[field.key] = value
  }
  if (Object.keys(data).length) out.data = data
  if (def.value?.slugged) out.slug = form.slug || null

  return out
}

const save = async () => {
  if (!def.value) return
  saving.value = true
  formError.value = ''
  try {
    if (editingId.value) await studySmartAdminApi.updateContentRecord(editingId.value, payload())
    else await studySmartAdminApi.createContentRecord(typeKey.value, payload())
    notify(editingId.value ? `${def.value.label.replace(/s$/, '')} saved.` : `${def.value.label.replace(/s$/, '')} created.`)
    dialog.value = false
    await load()
  } catch (e) {
    formError.value = errorMessage(e)
  } finally {
    saving.value = false
  }
}

const upload = async (field: CmsField, file: File | File[] | null) => {
  const chosen = Array.isArray(file) ? file[0] : file
  if (!chosen) return
  uploading.value = field.key
  formError.value = ''
  try {
    const res = await studySmartAdminApi.uploadFile(chosen, field.type === 'image' ? 'image' : 'file')
    form[field.key] = res.url
    notify('File uploaded.')
  } catch (e) {
    formError.value = errorMessage(e)
  } finally {
    uploading.value = null
  }
}

const togglePublished = async (r: CmsRecordRow) => {
  try {
    await studySmartAdminApi.updateContentRecord(r.id, { is_published: !r.is_published })
    r.is_published = !r.is_published
    notify(r.is_published ? 'Published.' : 'Unpublished.')
  } catch (e) {
    notify(errorMessage(e), 'error')
  }
}

const remove = async (r: CmsRecordRow) => {
  const ok = await confirm({ title: `Delete “${r.title}”?`, text: 'This cannot be undone.', confirmText: 'Delete' })
  if (!ok) return
  try {
    await studySmartAdminApi.deleteContentRecord(r.id)
    notify('Deleted.')
    await load()
  } catch (e) {
    notify(errorMessage(e), 'error')
  }
}

const formatDate = (value: string | null) => (value ? new Date(value).toLocaleString() : '—')

watch(typeKey, () => {
  rows.value = []
  search.value = ''
  load()
})
onMounted(load)
</script>

<template>
  <div>
    <div class="d-flex align-center flex-wrap ga-3 mb-4">
      <div>
        <h1 class="text-h5">{{ def?.label ?? 'Content' }}</h1>
        <div class="text-body-2 text-medium-emphasis">
          {{ rows.length }} {{ rows.length === 1 ? 'item' : 'items' }}
          <span v-if="def?.public"> · shown on the site at /{{ def.public.path }}</span>
        </div>
      </div>
      <v-spacer />
      <v-text-field v-model="search" placeholder="Search" density="compact" variant="outlined" hide-details prepend-inner-icon="ri-search-line" style="max-width: 260px" clearable />
      <v-btn color="primary" prepend-icon="ri-add-line" :disabled="!def" @click="open()">New {{ def?.label.toLowerCase().replace(/s$/, '') }}</v-btn>
    </div>

    <v-alert v-if="error" type="error" variant="tonal" class="mb-4" closable @click:close="error = ''">{{ error }}</v-alert>

    <v-card rounded="lg" variant="outlined">
      <v-table density="comfortable">
        <thead>
          <tr>
            <th>Title</th>
            <th>Status</th>
            <th class="text-right">Position</th>
            <th>{{ def?.fields.some(f => f.key === 'published_at') ? 'Publish date' : 'Updated' }}</th>
            <th class="text-right" />
          </tr>
        </thead>
        <tbody>
          <tr v-for="r in filtered" :key="r.id">
            <td>
              <div class="font-weight-medium">{{ r.title }}</div>
              <div v-if="r.summary" class="text-caption text-medium-emphasis text-truncate" style="max-width: 420px">{{ r.summary }}</div>
              <div v-if="r.file_url" class="text-caption"><a :href="r.file_url" target="_blank" rel="noopener">View file</a></div>
            </td>
            <td>
              <v-switch
                :model-value="r.is_published"
                :label="statusLabel(r)"
                color="success"
                density="compact"
                hide-details
                :aria-label="`Publish ${r.title}`"
                @update:model-value="togglePublished(r)"
              />
            </td>
            <td class="text-right">{{ r.position }}</td>
            <td>{{ formatDate(r.published_at ?? r.updated_at) }}</td>
            <td class="text-right text-no-wrap">
              <v-btn icon="ri-pencil-line" variant="text" size="small" :aria-label="`Edit ${r.title}`" @click="open(r)" />
              <v-btn icon="ri-delete-bin-line" variant="text" size="small" color="error" :aria-label="`Delete ${r.title}`" @click="remove(r)" />
            </td>
          </tr>
          <tr v-if="!loading && filtered.length === 0">
            <td colspan="5" class="text-medium-emphasis pa-6 text-center">
              {{ rows.length === 0 ? 'Nothing here yet. Use “New” to add the first one.' : 'No items match your search.' }}
            </td>
          </tr>
        </tbody>
      </v-table>
    </v-card>

    <v-dialog v-model="dialog" max-width="720" scrollable>
      <v-card rounded="lg">
        <v-card-title class="pa-4">{{ editingId ? 'Edit' : 'New' }} {{ def?.label.toLowerCase().replace(/s$/, '') }}</v-card-title>
        <v-card-text>
          <v-alert v-if="formError" type="error" variant="tonal" class="mb-4" role="alert">{{ formError }}</v-alert>
          <v-row dense>
            <template v-for="field in def?.fields ?? []" :key="field.key">
              <v-col v-if="field.type === 'bool'" cols="12" sm="6">
                <v-switch v-model="form[field.key]" :label="field.label" color="primary" hide-details density="comfortable" />
              </v-col>

              <v-col v-else-if="field.type === 'textarea'" cols="12">
                <v-textarea v-model="form[field.key]" :label="field.label + (field.required ? ' *' : '')" rows="4" auto-grow />
              </v-col>

              <v-col v-else-if="field.type === 'select'" cols="12" sm="6">
                <v-select v-model="form[field.key]" :items="field.options" :label="field.label + (field.required ? ' *' : '')" />
              </v-col>

              <v-col v-else-if="field.type === 'image' || field.type === 'file'" cols="12">
                <div class="text-body-2 mb-1">{{ field.label }}{{ field.required ? ' *' : '' }}</div>
                <div v-if="form[field.key] && field.type === 'image'" class="mb-2">
                  <v-img :src="String(form[field.key])" max-height="160" max-width="260" cover rounded="lg" :alt="field.label" />
                </div>
                <div v-else-if="form[field.key]" class="mb-2 text-body-2">
                  <a :href="String(form[field.key])" target="_blank" rel="noopener">Current file</a>
                </div>
                <v-file-input
                  :label="form[field.key] ? 'Replace' : 'Choose a file'"
                  :accept="field.type === 'image' ? 'image/*' : '.pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.txt,.zip,image/*'"
                  :loading="uploading === field.key"
                  density="comfortable"
                  variant="outlined"
                  hide-details="auto"
                  prepend-icon=""
                  prepend-inner-icon="ri-upload-2-line"
                  @update:model-value="(f: File | File[] | null) => upload(field, f)"
                />
                <v-text-field v-model="form[field.key]" class="mt-2" label="Or paste a link" density="comfortable" variant="outlined" hide-details="auto" />
              </v-col>

              <v-col v-else cols="12" :sm="field.type === 'number' || field.type === 'date' || field.type === 'datetime' ? 6 : 12">
                <v-text-field
                  v-model="form[field.key]"
                  :label="field.label + (field.required ? ' *' : '')"
                  :type="field.type === 'number' ? 'number' : field.type === 'url' ? 'url' : field.type === 'date' ? 'date' : field.type === 'datetime' ? 'datetime-local' : 'text'"
                  :min="field.type === 'number' ? 0 : undefined"
                  :hint="field.key === 'published_at' ? 'Leave empty to show straight away.' : undefined"
                  persistent-hint
                />
              </v-col>
            </template>

            <v-col v-if="def?.slugged" cols="12">
              <v-text-field v-model="form.slug" label="Web address (slug)" hint="Leave empty to create it from the title." persistent-hint prefix="/" />
            </v-col>
          </v-row>
        </v-card-text>
        <v-card-actions class="pa-4">
          <v-spacer />
          <v-btn variant="text" @click="dialog = false">Cancel</v-btn>
          <v-btn color="primary" :loading="saving" :disabled="saving || uploading !== null" @click="save">Save</v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>
  </div>
</template>
