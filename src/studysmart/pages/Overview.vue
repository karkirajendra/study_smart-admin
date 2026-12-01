<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { studySmartAdminApi } from '../api/studySmartAdminApi'
import { errorMessage } from '../api/client'
import type { Overview } from '../api/types'

const stats = ref<Overview | null>(null)
const error = ref('')

onMounted(async () => {
  try {
    stats.value = (await studySmartAdminApi.overview()).data
  } catch (e) {
    error.value = errorMessage(e)
  }
})

const cards = [
  { key: 'subjects', label: 'Subjects', icon: 'ri-book-open-line' },
  { key: 'topics', label: 'Topics', icon: 'ri-node-tree' },
  { key: 'questions', label: 'Questions', icon: 'ri-questionnaire-line' },
  { key: 'resources', label: 'Resources', icon: 'ri-links-line' },
  { key: 'flashcards', label: 'Flashcards', icon: 'ri-stack-line' },
  { key: 'students', label: 'Students', icon: 'ri-group-line' },
  { key: 'assessment_attempts', label: 'Assessment attempts', icon: 'ri-file-list-3-line' },
  { key: 'flashcard_reviews', label: 'Flashcard reviews', icon: 'ri-refresh-line' },
  { key: 'study_plans', label: 'Study plans generated', icon: 'ri-calendar-check-line' },
] as const
</script>

<template>
  <div>
    <h1 class="text-h5 mb-4">Catalogue and activity</h1>
    <v-alert v-if="error" type="error" variant="tonal" class="mb-4">{{ error }}</v-alert>
    <v-row>
      <v-col v-for="card in cards" :key="card.key" cols="12" sm="6" md="4" lg="3">
        <v-card rounded="lg" variant="outlined">
          <v-card-text class="d-flex align-center">
            <v-icon :icon="card.icon" size="32" class="mr-3" color="primary" />
            <div>
              <div class="text-caption text-medium-emphasis">{{ card.label }}</div>
              <div class="text-h5">{{ stats ? stats[card.key] : '—' }}</div>
            </div>
          </v-card-text>
        </v-card>
      </v-col>
    </v-row>
  </div>
</template>
