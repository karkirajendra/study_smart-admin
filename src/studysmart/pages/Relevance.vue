<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { studySmartAdminApi } from '../api/studySmartAdminApi'
import { errorMessage } from '../api/client'

type Item = Awaited<ReturnType<typeof studySmartAdminApi.relevanceQueue>>['data'][number]
const queue = ref<Item[]>([])
const summary = ref<Awaited<ReturnType<typeof studySmartAdminApi.relevanceSummary>>['data'] | null>(null)
const busy = ref(false)
const error = ref('')
const done = ref(0)

const labels: { value: 0 | 1 | 2; title: string; color: string }[] = [
  { value: 0, title: 'Not relevant', color: 'error' },
  { value: 1, title: 'Partly relevant', color: 'warning' },
  { value: 2, title: 'Directly relevant', color: 'success' },
]

const load = async () => {
  try {
    queue.value = (await studySmartAdminApi.relevanceQueue()).data
    summary.value = (await studySmartAdminApi.relevanceSummary()).data
  } catch (e) {
    error.value = errorMessage(e)
  }
}

const judge = async (value: 0 | 1 | 2) => {
  const item = queue.value[0]
  if (!item || busy.value) return
  busy.value = true
  error.value = ''
  try {
    await studySmartAdminApi.judge(item, item.resource.id, value)
    queue.value.shift()
    done.value++
    if (queue.value.length === 0) await load()
  } catch (e) {
    error.value = errorMessage(e)
  } finally {
    busy.value = false
  }
}

const pct = (n: number | null | undefined) => (n === null || n === undefined ? 'not yet (needs fully judged queries)' : `${Math.round(n * 1000) / 10}%`)

onMounted(load)
</script>

<template>
  <div>
    <h1 class="text-h5 mb-1">Relevance judging</h1>
    <p class="text-body-2 text-medium-emphasis mb-4">For each topic query, decide how well a resource answers it. Your judgements feed the Precision@5 figures in the evaluation (spec 13.2).</p>
    <v-alert v-if="error" type="error" variant="tonal" class="mb-4" closable @click:close="error = ''">{{ error }}</v-alert>

    <v-row>
      <v-col cols="12" md="7">
        <v-card v-if="queue[0]" rounded="lg" variant="outlined" class="pa-5">
          <div class="text-caption text-medium-emphasis mb-1">Query</div>
          <div class="text-h6 mb-4">{{ queue[0].query_text }}</div>
          <div class="text-caption text-medium-emphasis mb-1">Resource ({{ queue[0].resource.type }})</div>
          <div class="text-subtitle-1 font-weight-medium">{{ queue[0].resource.title }}</div>
          <p class="text-body-2 mb-1">{{ queue[0].resource.description || 'No description.' }}</p>
          <p class="text-caption text-medium-emphasis">Tags: {{ queue[0].resource.tags || 'none' }}</p>
          <div class="d-flex flex-wrap ga-2 mt-4">
            <v-btn v-for="l in labels" :key="l.value" :color="l.color" variant="tonal" :disabled="busy" @click="judge(l.value)">{{ l.title }}</v-btn>
          </div>
          <div class="text-caption text-medium-emphasis mt-3">Judged this session: {{ done }} · waiting: {{ queue.length }}</div>
        </v-card>
        <v-empty-state v-else headline="Nothing waiting" text="Every candidate in the queue has been judged. Thank you." />
      </v-col>

      <v-col cols="12" md="5">
        <v-card rounded="lg" variant="outlined" class="pa-4">
          <v-card-title class="px-0">Summary</v-card-title>
          <v-table density="compact" v-if="summary">
            <tbody>
              <tr><td>Judgements recorded</td><td class="text-right">{{ summary.judgements }}</td></tr>
              <tr><td>Queries fully judged</td><td class="text-right">{{ summary.scored_queries }} of {{ summary.queries }}</td></tr>
              <tr><td>Precision@5, keyword overlap</td><td class="text-right">{{ pct(summary.precision_at_5.keyword_overlap) }}</td></tr>
              <tr><td>Precision@5, TF-IDF cosine</td><td class="text-right">{{ pct(summary.precision_at_5.tfidf_cosine) }}</td></tr>
            </tbody>
          </v-table>
        </v-card>
      </v-col>
    </v-row>
  </div>
</template>
