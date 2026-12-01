<script setup lang="ts">
import { computed, onMounted, reactive, ref, watch } from 'vue'
import { studySmartAdminApi } from '../api/studySmartAdminApi'
import { errorMessage } from '../api/client'
import type { Flashcard, Question, Resource, TopicDetail } from '../api/types'
import { useFeedback } from '../composables/useFeedback'

const { confirm } = useFeedback()

const props = defineProps<{ id: string }>()
const topicId = computed(() => Number(props.id))

const detail = ref<TopicDetail | null>(null)
const tab = ref('prerequisites')
const error = ref('')
const notice = ref('')
const loading = ref(false)

// Prerequisites
const selectedPrereqs = ref<number[]>([])
const savingPrereqs = ref(false)

// Questions
const questions = ref<Question[]>([])
const questionDialog = ref(false)
const questionForm = reactive({ id: null as number | null, question: '', optionsText: '', correct_option: 0, is_published: false })
const savingQuestion = ref(false)

// Resources
const resources = ref<Resource[]>([])
const resourceDialog = ref(false)
const resourceForm = reactive({ id: null as number | null, title: '', type: 'notes' as Resource['type'], description: '', tags: '', location: '', licence: '', is_published: false })
const savingResource = ref(false)
const resourceTypes = ['notes', 'video', 'article', 'book', 'exercise']

// Flashcards
const flashcards = ref<Flashcard[]>([])
const cardDialog = ref(false)
const cardForm = reactive({ id: null as number | null, prompt: '', answer: '', is_published: false })
const savingCard = ref(false)

const prereqOptions = computed(() => (detail.value?.subject_topics ?? []).filter(t => t.id !== topicId.value))

const load = async () => {
  loading.value = true
  error.value = ''
  try {
    detail.value = (await studySmartAdminApi.topic(topicId.value)).data
    selectedPrereqs.value = [...detail.value.prerequisite_ids]
    questions.value = (await studySmartAdminApi.questions(topicId.value)).data
    resources.value = (await studySmartAdminApi.resources(topicId.value)).data
    flashcards.value = (await studySmartAdminApi.flashcards(topicId.value)).data
  } catch (e) {
    error.value = errorMessage(e)
  } finally {
    loading.value = false
  }
}

const savePrerequisites = async () => {
  savingPrereqs.value = true
  error.value = ''
  notice.value = ''
  try {
    await studySmartAdminApi.setPrerequisites(topicId.value, selectedPrereqs.value)
    notice.value = 'Prerequisites saved. The subject graph has no cycles.'
    await load()
  } catch (e) {
    // The server rejects cycles and self-links (FR-02); the message explains which link to drop.
    error.value = errorMessage(e)
  } finally {
    savingPrereqs.value = false
  }
}

// ── Questions ─────────────────────────────────────────────────────────────
const openQuestion = (q?: Question) => {
  Object.assign(questionForm, q
    ? { id: q.id, question: q.question, optionsText: q.options.join('\n'), correct_option: q.correct_option, is_published: q.is_published }
    : { id: null, question: '', optionsText: 'A\nB\nC\nD', correct_option: 0, is_published: false })
  questionDialog.value = true
}

const saveQuestion = async () => {
  savingQuestion.value = true
  error.value = ''
  const payload = {
    question: questionForm.question,
    options: questionForm.optionsText.split('\n').map(o => o.trim()).filter(Boolean),
    correct_option: Number(questionForm.correct_option),
    is_published: questionForm.is_published,
  }
  try {
    if (questionForm.id) await studySmartAdminApi.updateQuestion(questionForm.id, payload)
    else await studySmartAdminApi.createQuestion(topicId.value, payload)
    questionDialog.value = false
    await load()
  } catch (e) {
    error.value = errorMessage(e)
  } finally {
    savingQuestion.value = false
  }
}

const removeQuestion = async (q: Question) => {
  if (!(await confirm({ title: 'Delete this question? Questions students have answered are archived instead.', confirmText: 'Continue' }))) return
  notice.value = (await studySmartAdminApi.deleteQuestion(q.id)).message
  await load()
}

// ── Resources ─────────────────────────────────────────────────────────────
const openResource = (r?: Resource) => {
  Object.assign(resourceForm, r
    ? { id: r.id, title: r.title, type: r.type, description: r.description ?? '', tags: r.tags ?? '', location: r.location ?? '', licence: r.licence ?? '', is_published: r.is_published }
    : { id: null, title: '', type: 'notes', description: '', tags: '', location: '', licence: '', is_published: false })
  resourceDialog.value = true
}

const saveResource = async () => {
  savingResource.value = true
  error.value = ''
  const { id, ...payload } = resourceForm
  try {
    if (id) await studySmartAdminApi.updateResource(id, payload)
    else await studySmartAdminApi.createResource(topicId.value, payload)
    resourceDialog.value = false
    await load()
  } catch (e) {
    error.value = errorMessage(e)
  } finally {
    savingResource.value = false
  }
}

const removeResource = async (r: Resource) => {
  if (!(await confirm({ title: `Delete resource "${r.title}"?`, confirmText: 'Delete' }))) return
  await studySmartAdminApi.deleteResource(r.id)
  await load()
}

// ── Flashcards ────────────────────────────────────────────────────────────
const openCard = (c?: Flashcard) => {
  Object.assign(cardForm, c ? { id: c.id, prompt: c.prompt, answer: c.answer, is_published: c.is_published } : { id: null, prompt: '', answer: '', is_published: false })
  cardDialog.value = true
}

const saveCard = async () => {
  savingCard.value = true
  error.value = ''
  const { id, ...payload } = cardForm
  try {
    if (id) await studySmartAdminApi.updateFlashcard(id, payload)
    else await studySmartAdminApi.createFlashcard(topicId.value, payload)
    cardDialog.value = false
    await load()
  } catch (e) {
    error.value = errorMessage(e)
  } finally {
    savingCard.value = false
  }
}

const removeCard = async (c: Flashcard) => {
  if (!(await confirm({ title: 'Delete this flashcard?', confirmText: 'Delete' }))) return
  await studySmartAdminApi.deleteFlashcard(c.id)
  await load()
}

onMounted(load)
watch(topicId, load)
</script>

<template>
  <div>
    <div class="text-body-2 mb-2">
      <router-link :to="{ name: 'studysmart-subject', params: { id: detail?.topic.subject_id ?? 0 } }">← Subject</router-link>
    </div>
    <h1 class="text-h5 mb-1">{{ detail?.topic.title ?? 'Topic' }}</h1>
    <div class="text-body-2 text-medium-emphasis mb-4">
      {{ detail?.topic.estimated_minutes }} min per session · importance {{ detail?.topic.importance }}
    </div>

    <v-alert v-if="error" type="error" variant="tonal" class="mb-4" closable @click:close="error = ''">{{ error }}</v-alert>
    <v-alert v-if="notice" type="success" variant="tonal" class="mb-4" closable @click:close="notice = ''">{{ notice }}</v-alert>

    <v-tabs v-model="tab" color="primary" class="mb-4">
      <v-tab value="prerequisites">Prerequisites</v-tab>
      <v-tab value="questions">Questions ({{ questions.length }})</v-tab>
      <v-tab value="resources">Resources ({{ resources.length }})</v-tab>
      <v-tab value="flashcards">Flashcards ({{ flashcards.length }})</v-tab>
    </v-tabs>

    <v-window v-model="tab">
      <v-window-item value="prerequisites">
        <v-card rounded="lg" variant="outlined" class="pa-4">
          <p class="text-body-2 mb-3">
            Students cannot study this topic until its prerequisites are mastered. Saving is rejected if it would create a cycle.
          </p>
          <v-select
            v-model="selectedPrereqs"
            :items="prereqOptions"
            item-title="title"
            item-value="id"
            label="Direct prerequisites"
            multiple
            chips
            closable-chips
          />
          <v-btn color="primary" :loading="savingPrereqs" :disabled="loading" @click="savePrerequisites">Save prerequisites</v-btn>
        </v-card>
      </v-window-item>

      <v-window-item value="questions">
        <div class="d-flex justify-end mb-3">
          <v-btn color="primary" prepend-icon="ri-add-line" @click="openQuestion()">New question</v-btn>
        </div>
        <v-card rounded="lg" variant="outlined">
          <v-data-table
            :headers="[{ title: 'Question', key: 'question' }, { title: 'Options', key: 'options' }, { title: 'v', key: 'version', align: 'end' as const }, { title: '', key: 'actions', sortable: false, align: 'end' as const }]"
            :items="questions" item-value="id" hover
          >
            <template #item.question="{ item }">{{ item.question }}</template>
            <template #item.options="{ item }">{{ item.options.length }} options · answer {{ item.correct_option + 1 }}</template>
            <template #item.actions="{ item }">
              <v-btn icon="ri-pencil-line" variant="text" size="small" @click="openQuestion(item)" />
              <v-btn icon="ri-delete-bin-line" variant="text" size="small" color="error" @click="removeQuestion(item)" />
            </template>
          </v-data-table>
        </v-card>
      </v-window-item>

      <v-window-item value="resources">
        <div class="d-flex justify-end mb-3">
          <v-btn color="primary" prepend-icon="ri-add-line" @click="openResource()">New resource</v-btn>
        </div>
        <v-card rounded="lg" variant="outlined">
          <v-data-table
            :headers="[{ title: 'Title', key: 'title' }, { title: 'Type', key: 'type' }, { title: 'Licence', key: 'licence' }, { title: 'Published', key: 'is_published' }, { title: '', key: 'actions', sortable: false, align: 'end' as const }]"
            :items="resources" item-value="id" hover
          >
            <template #item.is_published="{ item }">{{ item.is_published ? 'Yes' : 'No' }}</template>
            <template #item.actions="{ item }">
              <v-btn icon="ri-pencil-line" variant="text" size="small" @click="openResource(item)" />
              <v-btn icon="ri-delete-bin-line" variant="text" size="small" color="error" @click="removeResource(item)" />
            </template>
          </v-data-table>
        </v-card>
      </v-window-item>

      <v-window-item value="flashcards">
        <div class="d-flex justify-end mb-3">
          <v-btn color="primary" prepend-icon="ri-add-line" @click="openCard()">New flashcard</v-btn>
        </div>
        <v-card rounded="lg" variant="outlined">
          <v-data-table
            :headers="[{ title: 'Prompt', key: 'prompt' }, { title: 'Answer', key: 'answer' }, { title: 'Published', key: 'is_published' }, { title: '', key: 'actions', sortable: false, align: 'end' as const }]"
            :items="flashcards" item-value="id" hover
          >
            <template #item.is_published="{ item }">{{ item.is_published ? 'Yes' : 'No' }}</template>
            <template #item.actions="{ item }">
              <v-btn icon="ri-pencil-line" variant="text" size="small" @click="openCard(item)" />
              <v-btn icon="ri-delete-bin-line" variant="text" size="small" color="error" @click="removeCard(item)" />
            </template>
          </v-data-table>
        </v-card>
      </v-window-item>
    </v-window>

    <!-- Question dialog -->
    <v-dialog v-model="questionDialog" max-width="640">
      <v-card rounded="lg">
        <v-card-title class="pa-4">{{ questionForm.id ? 'Edit question' : 'New question' }}</v-card-title>
        <v-card-text>
          <v-textarea v-model="questionForm.question" label="Question" rows="2" auto-grow />
          <v-textarea v-model="questionForm.optionsText" label="Options (one per line, 2–6)" rows="4" auto-grow />
          <v-text-field v-model.number="questionForm.correct_option" type="number" min="0" label="Correct option number (0 = first line)" />
          <v-switch v-model="questionForm.is_published" label="Published" color="primary" hide-details />
        </v-card-text>
        <v-card-actions class="pa-4">
          <v-spacer />
          <v-btn variant="text" @click="questionDialog = false">Cancel</v-btn>
          <v-btn color="primary" :loading="savingQuestion" @click="saveQuestion">Save</v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>

    <!-- Resource dialog -->
    <v-dialog v-model="resourceDialog" max-width="640">
      <v-card rounded="lg">
        <v-card-title class="pa-4">{{ resourceForm.id ? 'Edit resource' : 'New resource' }}</v-card-title>
        <v-card-text>
          <v-text-field v-model="resourceForm.title" label="Title" />
          <v-select v-model="resourceForm.type" :items="resourceTypes" label="Type" />
          <v-textarea v-model="resourceForm.description" label="Description" rows="2" auto-grow />
          <v-text-field v-model="resourceForm.tags" label="Tags (matched by recommendations)" />
          <v-text-field v-model="resourceForm.location" label="Link or location" />
          <v-text-field v-model="resourceForm.licence" label="Licence or permission" />
          <v-switch v-model="resourceForm.is_published" label="Published" color="primary" hide-details />
        </v-card-text>
        <v-card-actions class="pa-4">
          <v-spacer />
          <v-btn variant="text" @click="resourceDialog = false">Cancel</v-btn>
          <v-btn color="primary" :loading="savingResource" :disabled="!resourceForm.title" @click="saveResource">Save</v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>

    <!-- Flashcard dialog -->
    <v-dialog v-model="cardDialog" max-width="560">
      <v-card rounded="lg">
        <v-card-title class="pa-4">{{ cardForm.id ? 'Edit flashcard' : 'New flashcard' }}</v-card-title>
        <v-card-text>
          <v-textarea v-model="cardForm.prompt" label="Prompt" rows="2" auto-grow />
          <v-textarea v-model="cardForm.answer" label="Answer" rows="2" auto-grow />
          <v-switch v-model="cardForm.is_published" label="Published" color="primary" hide-details />
        </v-card-text>
        <v-card-actions class="pa-4">
          <v-spacer />
          <v-btn variant="text" @click="cardDialog = false">Cancel</v-btn>
          <v-btn color="primary" :loading="savingCard" :disabled="!cardForm.prompt || !cardForm.answer" @click="saveCard">Save</v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>
  </div>
</template>
