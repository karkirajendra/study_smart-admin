<script setup lang="ts">
import { onMounted, reactive, ref } from 'vue'
import { studySmartAdminApi } from '../api/studySmartAdminApi'
import { errorMessage } from '../api/client'
import type { CmsPageRow } from '../api/types'
import { useFeedback } from '../composables/useFeedback'

const { confirm } = useFeedback()

const pages = ref<CmsPageRow[]>([])
const error = ref('')
const notice = ref('')
const dialog = ref(false)
const saving = ref(false)
const form = reactive({ id: null as number | null, title: '', slug: '', body: '', is_published: false })

const headers = [
  { title: 'Title', key: 'title' },
  { title: 'Address', key: 'slug' },
  { title: 'Published', key: 'is_published' },
  { title: '', key: 'actions', sortable: false, align: 'end' as const },
]

const load = async () => {
  try {
    pages.value = (await studySmartAdminApi.cmsPages()).data
  } catch (e) {
    error.value = errorMessage(e)
  }
}

const openNew = () => Object.assign(form, { id: null, title: '', slug: '', body: '', is_published: false }) && (dialog.value = true)
const openEdit = (p: CmsPageRow) => { Object.assign(form, { ...p }); dialog.value = true }

const save = async () => {
  saving.value = true
  error.value = ''
  const payload = { title: form.title, slug: form.slug || undefined, body: form.body, is_published: form.is_published }
  try {
    if (form.id) await studySmartAdminApi.updateCmsPage(form.id, payload)
    else await studySmartAdminApi.createCmsPage(payload)
    notice.value = 'Page saved.'
    dialog.value = false
    await load()
  } catch (e) {
    error.value = errorMessage(e)
  } finally {
    saving.value = false
  }
}

const remove = async (p: CmsPageRow) => {
  if (!(await confirm({ title: `Delete "${p.title}"?`, confirmText: 'Delete' }))) return
  await studySmartAdminApi.deleteCmsPage(p.id)
  await load()
}

onMounted(load)
</script>

<template>
  <div>
    <div class="d-flex align-center mb-4">
      <h1 class="text-h5">CMS pages</h1>
      <v-spacer />
      <v-btn color="primary" prepend-icon="ri-add-line" @click="openNew">New page</v-btn>
    </div>
    <p class="text-body-2 text-medium-emphasis mb-4">Published pages appear at <code>/studysmart/pages/&lt;address&gt;</code>. Bodies are cleaned of scripts before students see them.</p>
    <v-alert v-if="error" type="error" variant="tonal" class="mb-4" closable @click:close="error = ''">{{ error }}</v-alert>
    <v-alert v-if="notice" type="success" variant="tonal" class="mb-4" closable @click:close="notice = ''">{{ notice }}</v-alert>

    <v-card rounded="lg" variant="outlined">
      <v-data-table :headers="headers" :items="pages" item-value="id" hover>
        <template #item.is_published="{ item }">
          <v-chip size="small" :color="item.is_published ? 'success' : 'default'" variant="tonal">{{ item.is_published ? 'Published' : 'Draft' }}</v-chip>
        </template>
        <template #item.actions="{ item }">
          <v-btn icon="ri-pencil-line" variant="text" size="small" @click="openEdit(item)" />
          <v-btn icon="ri-delete-bin-line" variant="text" size="small" color="error" @click="remove(item)" />
        </template>
      </v-data-table>
    </v-card>

    <v-dialog v-model="dialog" max-width="720">
      <v-card rounded="lg">
        <v-card-title class="pa-4">{{ form.id ? 'Edit page' : 'New page' }}</v-card-title>
        <v-card-text>
          <v-text-field v-model="form.title" label="Title" />
          <v-text-field v-model="form.slug" label="Address (leave blank to generate)" />
          <v-textarea v-model="form.body" label="HTML body" rows="12" auto-grow class="font-mono" />
          <v-switch v-model="form.is_published" label="Published" color="primary" hide-details />
        </v-card-text>
        <v-card-actions class="pa-4">
          <v-spacer />
          <v-btn variant="text" @click="dialog = false">Cancel</v-btn>
          <v-btn color="primary" :loading="saving" :disabled="!form.title || !form.body" @click="save">Save</v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>
  </div>
</template>
