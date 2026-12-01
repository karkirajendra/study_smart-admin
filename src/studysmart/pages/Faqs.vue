<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue'
import { studySmartAdminApi } from '../api/studySmartAdminApi'
import { errorMessage } from '../api/client'
import type { FaqCategoryRow, FaqRow } from '../api/types'
import { useFeedback } from '../composables/useFeedback'

const { confirm } = useFeedback()

const categories = ref<FaqCategoryRow[]>([])
const faqs = ref<FaqRow[]>([])
const error = ref('')
const notice = ref('')
const saving = ref(false)
const filterCategory = ref<number | null>(null)

const catDialog = ref(false)
const catForm = reactive({ id: null as number | null, name: '', position: 0, is_active: true })
const faqDialog = ref(false)
const faqForm = reactive({ id: null as number | null, faq_category_id: null as number | null, question: '', short_answer: '', answer: '', tags: '', position: 0, is_active: true })

const visibleFaqs = computed(() => faqs.value.filter(f => filterCategory.value === null || f.faq_category_id === filterCategory.value))

const load = async () => {
  try {
    categories.value = (await studySmartAdminApi.faqCategories()).data
    faqs.value = (await studySmartAdminApi.faqs()).data
  } catch (e) {
    error.value = errorMessage(e)
  }
}

const run = async (action: () => Promise<unknown>, message: string, close?: () => void) => {
  saving.value = true
  error.value = ''
  try {
    await action()
    notice.value = message
    close?.()
    await load()
  } catch (e) {
    error.value = errorMessage(e)
  } finally {
    saving.value = false
  }
}

const openCategory = (c?: FaqCategoryRow) => {
  Object.assign(catForm, c ? { id: c.id, name: c.name, position: c.position, is_active: c.is_active } : { id: null, name: '', position: categories.value.length, is_active: true })
  catDialog.value = true
}
const saveCategory = () => run(() => studySmartAdminApi.saveFaqCategory(catForm.id, { name: catForm.name, position: Number(catForm.position), is_active: catForm.is_active }), 'Category saved.', () => (catDialog.value = false))
const removeCategory = async (c: FaqCategoryRow) => {
  if (!(await confirm({ title: `Delete category "${c.name}"? Its FAQs are kept.`, confirmText: 'Delete' }))) return
  await run(() => studySmartAdminApi.deleteFaqCategory(c.id), 'Category deleted.')
}

const openFaq = (f?: FaqRow) => {
  Object.assign(faqForm, f
    ? { id: f.id, faq_category_id: f.faq_category_id, question: f.question, short_answer: f.short_answer ?? '', answer: f.answer ?? '', tags: f.tags ?? '', position: f.position, is_active: f.is_active }
    : { id: null, faq_category_id: filterCategory.value, question: '', short_answer: '', answer: '', tags: '', position: faqs.value.length, is_active: true })
  faqDialog.value = true
}
const saveFaq = () => run(() => studySmartAdminApi.saveFaq(faqForm.id, {
  faq_category_id: faqForm.faq_category_id, question: faqForm.question, short_answer: faqForm.short_answer || null,
  answer: faqForm.answer || null, tags: faqForm.tags || null, position: Number(faqForm.position), is_active: faqForm.is_active,
}), 'FAQ saved.', () => (faqDialog.value = false))
const removeFaq = async (f: FaqRow) => {
  if (!(await confirm({ title: `Delete "${f.question}"?`, confirmText: 'Delete' }))) return
  await run(() => studySmartAdminApi.deleteFaq(f.id), 'FAQ deleted.')
}

onMounted(load)
</script>

<template>
  <div>
    <h1 class="text-h5 mb-1">FAQs</h1>
    <p class="text-body-2 text-medium-emphasis mb-4">Published FAQs appear on the public FAQ page, grouped by category. Lower position numbers show first.</p>
    <v-alert v-if="error" type="error" variant="tonal" class="mb-4" closable @click:close="error = ''">{{ error }}</v-alert>
    <v-alert v-if="notice" type="success" variant="tonal" class="mb-4" closable @click:close="notice = ''">{{ notice }}</v-alert>

    <v-card rounded="lg" variant="outlined" class="mb-6">
      <v-card-item>
        <v-card-title>Categories</v-card-title>
        <template #append><v-btn color="primary" size="small" prepend-icon="ri-add-line" @click="openCategory()">New category</v-btn></template>
      </v-card-item>
      <v-table density="comfortable">
        <thead><tr><th>Name</th><th class="text-right">Position</th><th class="text-right">FAQs</th><th>Active</th><th /></tr></thead>
        <tbody>
          <tr v-for="c in categories" :key="c.id">
            <td>{{ c.name }}</td>
            <td class="text-right">{{ c.position }}</td>
            <td class="text-right">{{ c.faqs_count ?? 0 }}</td>
            <td>{{ c.is_active ? 'Yes' : 'No' }}</td>
            <td class="text-right">
              <v-btn icon="ri-pencil-line" variant="text" size="small" @click="openCategory(c)" />
              <v-btn icon="ri-delete-bin-line" variant="text" size="small" color="error" @click="removeCategory(c)" />
            </td>
          </tr>
          <tr v-if="categories.length === 0"><td colspan="5" class="text-medium-emphasis">No categories yet.</td></tr>
        </tbody>
      </v-table>
    </v-card>

    <v-card rounded="lg" variant="outlined">
      <v-card-item>
        <v-card-title>Questions</v-card-title>
        <template #append>
          <div class="d-flex ga-2">
            <v-select v-model="filterCategory" :items="[{ title: 'All categories', value: null }, ...categories.map(c => ({ title: c.name, value: c.id }))]" density="compact" hide-details style="min-width: 200px" />
            <v-btn color="primary" size="small" prepend-icon="ri-add-line" @click="openFaq()">New FAQ</v-btn>
          </div>
        </template>
      </v-card-item>
      <v-table density="comfortable">
        <thead><tr><th>Question</th><th>Category</th><th class="text-right">Position</th><th>Active</th><th /></tr></thead>
        <tbody>
          <tr v-for="f in visibleFaqs" :key="f.id">
            <td>{{ f.question }}</td>
            <td>{{ f.category?.name ?? '—' }}</td>
            <td class="text-right">{{ f.position }}</td>
            <td>{{ f.is_active ? 'Yes' : 'No' }}</td>
            <td class="text-right">
              <v-btn icon="ri-pencil-line" variant="text" size="small" @click="openFaq(f)" />
              <v-btn icon="ri-delete-bin-line" variant="text" size="small" color="error" @click="removeFaq(f)" />
            </td>
          </tr>
          <tr v-if="visibleFaqs.length === 0"><td colspan="5" class="text-medium-emphasis">No FAQs here yet.</td></tr>
        </tbody>
      </v-table>
    </v-card>

    <v-dialog v-model="catDialog" max-width="480">
      <v-card rounded="lg">
        <v-card-title class="pa-4">{{ catForm.id ? 'Edit category' : 'New category' }}</v-card-title>
        <v-card-text>
          <v-text-field v-model="catForm.name" label="Name" />
          <v-text-field v-model.number="catForm.position" type="number" min="0" label="Position" />
          <v-switch v-model="catForm.is_active" label="Shown on the site" color="primary" hide-details />
        </v-card-text>
        <v-card-actions class="pa-4"><v-spacer /><v-btn variant="text" @click="catDialog = false">Cancel</v-btn><v-btn color="primary" :loading="saving" :disabled="!catForm.name" @click="saveCategory">Save</v-btn></v-card-actions>
      </v-card>
    </v-dialog>

    <v-dialog v-model="faqDialog" max-width="720">
      <v-card rounded="lg">
        <v-card-title class="pa-4">{{ faqForm.id ? 'Edit FAQ' : 'New FAQ' }}</v-card-title>
        <v-card-text>
          <v-select v-model="faqForm.faq_category_id" :items="[{ title: 'No category', value: null }, ...categories.map(c => ({ title: c.name, value: c.id }))]" label="Category" />
          <v-text-field v-model="faqForm.question" label="Question" />
          <v-text-field v-model="faqForm.short_answer" label="Short answer (optional)" />
          <v-textarea v-model="faqForm.answer" label="Full answer (HTML allowed)" rows="6" auto-grow />
          <v-row dense>
            <v-col cols="12" sm="6"><v-text-field v-model="faqForm.tags" label="Tags" /></v-col>
            <v-col cols="12" sm="6"><v-text-field v-model.number="faqForm.position" type="number" min="0" label="Position" /></v-col>
          </v-row>
          <v-switch v-model="faqForm.is_active" label="Published" color="primary" hide-details />
        </v-card-text>
        <v-card-actions class="pa-4"><v-spacer /><v-btn variant="text" @click="faqDialog = false">Cancel</v-btn><v-btn color="primary" :loading="saving" :disabled="!faqForm.question" @click="saveFaq">Save</v-btn></v-card-actions>
      </v-card>
    </v-dialog>
  </div>
</template>
