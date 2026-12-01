<script setup lang="ts">
import { onMounted, reactive, ref } from 'vue'
import { studySmartAdminApi } from '../api/studySmartAdminApi'
import { errorMessage } from '../api/client'
import type { Subject } from '../api/types'
import { useFeedback } from '../composables/useFeedback'

const { confirm } = useFeedback()

const subjects = ref<Subject[]>([])
const loading = ref(false)
const error = ref('')
const dialog = ref(false)
const saving = ref(false)
const editingId = ref<number | null>(null)
const form = reactive({ name: '', description: '', is_published: false })

const headers = [
  { title: 'Name', key: 'name' },
  { title: 'Topics', key: 'topics_count', align: 'end' as const },
  { title: 'Published', key: 'is_published' },
  { title: '', key: 'actions', sortable: false, align: 'end' as const },
]

const load = async () => {
  loading.value = true
  try {
    subjects.value = (await studySmartAdminApi.subjects()).data
  } catch (e) {
    error.value = errorMessage(e)
  } finally {
    loading.value = false
  }
}

const openCreate = () => {
  editingId.value = null
  Object.assign(form, { name: '', description: '', is_published: false })
  dialog.value = true
}

const openEdit = (s: Subject) => {
  editingId.value = s.id
  Object.assign(form, { name: s.name, description: s.description ?? '', is_published: s.is_published })
  dialog.value = true
}

const save = async () => {
  saving.value = true
  error.value = ''
  try {
    if (editingId.value) await studySmartAdminApi.updateSubject(editingId.value, { ...form })
    else await studySmartAdminApi.createSubject({ ...form })
    dialog.value = false
    await load()
  } catch (e) {
    error.value = errorMessage(e)
  } finally {
    saving.value = false
  }
}

const remove = async (s: Subject) => {
  if (!(await confirm({ title: `Delete or archive "${s.name}"? Subjects with student history are archived instead.`, confirmText: 'Continue' }))) return
  try {
    const res = await studySmartAdminApi.deleteSubject(s.id)
    error.value = res.message
    await load()
  } catch (e) {
    error.value = errorMessage(e)
  }
}

onMounted(load)
</script>

<template>
  <div>
    <div class="d-flex align-center mb-4">
      <h1 class="text-h5">Subjects</h1>
      <v-spacer />
      <v-btn color="primary" prepend-icon="ri-add-line" @click="openCreate">New subject</v-btn>
    </div>
    <v-alert v-if="error" type="info" variant="tonal" class="mb-4" closable @click:close="error = ''">{{ error }}</v-alert>

    <v-card rounded="lg" variant="outlined">
      <v-data-table :headers="headers" :items="subjects" :loading="loading" item-value="id" hover>
        <template #item.name="{ item }">
          <router-link :to="{ name: 'studysmart-subject', params: { id: item.id } }" class="text-primary">
            {{ item.name }}
          </router-link>
        </template>
        <template #item.is_published="{ item }">
          <v-chip size="small" :color="item.is_published ? 'success' : 'default'" variant="tonal">
            {{ item.is_published ? 'Published' : 'Draft' }}
          </v-chip>
        </template>
        <template #item.actions="{ item }">
          <v-btn icon="ri-pencil-line" variant="text" size="small" @click="openEdit(item)" />
          <v-btn icon="ri-delete-bin-line" variant="text" size="small" color="error" @click="remove(item)" />
        </template>
      </v-data-table>
    </v-card>

    <v-dialog v-model="dialog" max-width="560">
      <v-card rounded="lg">
        <v-card-title class="pa-4">{{ editingId ? 'Edit subject' : 'New subject' }}</v-card-title>
        <v-card-text>
          <v-text-field v-model="form.name" label="Name" required />
          <v-textarea v-model="form.description" label="Description" rows="3" auto-grow />
          <v-switch v-model="form.is_published" label="Published to students" color="primary" hide-details />
        </v-card-text>
        <v-card-actions class="pa-4">
          <v-spacer />
          <v-btn variant="text" @click="dialog = false">Cancel</v-btn>
          <v-btn color="primary" :loading="saving" :disabled="!form.name" @click="save">Save</v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>
  </div>
</template>
