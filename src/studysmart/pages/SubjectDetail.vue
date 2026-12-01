<script setup lang="ts">
import { computed, onMounted, reactive, ref, watch } from 'vue'
import { studySmartAdminApi } from '../api/studySmartAdminApi'
import { errorMessage } from '../api/client'
import type { Subject, Topic } from '../api/types'
import { useFeedback } from '../composables/useFeedback'

const { confirm } = useFeedback()

const props = defineProps<{ id: string }>()
const subjectId = computed(() => Number(props.id))

const subject = ref<Subject | null>(null)
const topics = ref<Topic[]>([])
const loading = ref(false)
const error = ref('')
const dialog = ref(false)
const saving = ref(false)
const editingId = ref<number | null>(null)
const form = reactive({
  title: '',
  description: '',
  keywords: '',
  estimated_minutes: 45,
  importance: 50,
  sort_order: 0,
  is_published: false,
})

const headers = [
  { title: '#', key: 'sort_order', align: 'end' as const },
  { title: 'Topic', key: 'title' },
  { title: 'Minutes', key: 'estimated_minutes', align: 'end' as const },
  { title: 'Importance', key: 'importance', align: 'end' as const },
  { title: 'Questions', key: 'questions_count', align: 'end' as const },
  { title: 'Cards', key: 'flashcards_count', align: 'end' as const },
  { title: 'Published', key: 'is_published' },
  { title: '', key: 'actions', sortable: false, align: 'end' as const },
]

const load = async () => {
  loading.value = true
  error.value = ''
  try {
    const all = await studySmartAdminApi.subjects()
    subject.value = all.data.find(s => s.id === subjectId.value) ?? null
    topics.value = (await studySmartAdminApi.topics(subjectId.value)).data
  } catch (e) {
    error.value = errorMessage(e)
  } finally {
    loading.value = false
  }
}

const openCreate = () => {
  editingId.value = null
  Object.assign(form, { title: '', description: '', keywords: '', estimated_minutes: 45, importance: 50, sort_order: topics.value.length, is_published: false })
  dialog.value = true
}

const openEdit = (t: Topic) => {
  editingId.value = t.id
  Object.assign(form, {
    title: t.title,
    description: t.description ?? '',
    keywords: t.keywords ?? '',
    estimated_minutes: t.estimated_minutes,
    importance: t.importance,
    sort_order: t.sort_order,
    is_published: t.is_published,
  })
  dialog.value = true
}

const save = async () => {
  saving.value = true
  error.value = ''
  try {
    if (editingId.value) await studySmartAdminApi.updateTopic(editingId.value, { ...form })
    else await studySmartAdminApi.createTopic(subjectId.value, { ...form })
    dialog.value = false
    await load()
  } catch (e) {
    error.value = errorMessage(e)
  } finally {
    saving.value = false
  }
}

const remove = async (t: Topic) => {
  if (!(await confirm({ title: `Delete or archive "${t.title}"?`, confirmText: 'Continue' }))) return
  try {
    error.value = (await studySmartAdminApi.deleteTopic(t.id)).message
    await load()
  } catch (e) {
    error.value = errorMessage(e)
  }
}

onMounted(load)
watch(subjectId, load)
</script>

<template>
  <div>
    <div class="text-body-2 mb-2"><router-link :to="{ name: 'studysmart-subjects' }">← Subjects</router-link></div>
    <div class="d-flex align-center mb-4">
      <h1 class="text-h5">{{ subject?.name ?? 'Subject' }}</h1>
      <v-spacer />
      <v-btn color="primary" prepend-icon="ri-add-line" @click="openCreate">New topic</v-btn>
    </div>
    <v-alert v-if="error" type="info" variant="tonal" class="mb-4" closable @click:close="error = ''">{{ error }}</v-alert>

    <v-card rounded="lg" variant="outlined">
      <v-data-table :headers="headers" :items="topics" :loading="loading" item-value="id" hover>
        <template #item.title="{ item }">
          <router-link :to="{ name: 'studysmart-topic', params: { id: item.id } }" class="text-primary">{{ item.title }}</router-link>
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

    <v-dialog v-model="dialog" max-width="640">
      <v-card rounded="lg">
        <v-card-title class="pa-4">{{ editingId ? 'Edit topic' : 'New topic' }}</v-card-title>
        <v-card-text>
          <v-text-field v-model="form.title" label="Title" required />
          <v-row dense>
            <v-col cols="12" sm="4"><v-text-field v-model.number="form.estimated_minutes" type="number" label="Session minutes" min="1" max="600" /></v-col>
            <v-col cols="12" sm="4"><v-text-field v-model.number="form.importance" type="number" label="Importance (0–100)" min="0" max="100" /></v-col>
            <v-col cols="12" sm="4"><v-text-field v-model.number="form.sort_order" type="number" label="Catalogue order" min="0" /></v-col>
          </v-row>
          <v-text-field v-model="form.keywords" label="Keywords (for resource matching)" />
          <v-textarea v-model="form.description" label="Description" rows="2" auto-grow />
          <v-switch v-model="form.is_published" label="Published to students" color="primary" hide-details />
        </v-card-text>
        <v-card-actions class="pa-4">
          <v-spacer />
          <v-btn variant="text" @click="dialog = false">Cancel</v-btn>
          <v-btn color="primary" :loading="saving" :disabled="!form.title" @click="save">Save</v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>
  </div>
</template>
