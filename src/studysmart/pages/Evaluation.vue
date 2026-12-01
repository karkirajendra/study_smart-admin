<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { studySmartAdminApi } from '../api/studySmartAdminApi'
import { errorMessage } from '../api/client'
import type { EvaluationResults } from '../api/types'

const reports = ref<{ name: string; created_at: string }[]>([])
const selected = ref<string | null>(null)
const results = ref<EvaluationResults | null>(null)
const error = ref('')
const notice = ref('')
const busy = ref(false)

const pct = (n: number) => `${Math.round(n * 1000) / 10}%`

const load = async () => {
  try {
    reports.value = (await studySmartAdminApi.evaluationReports()).data
    if (!selected.value && reports.value.length) await open(reports.value[0].name)
  } catch (e) {
    error.value = errorMessage(e)
  }
}

const open = async (name: string) => {
  selected.value = name
  error.value = ''
  try {
    results.value = (await studySmartAdminApi.evaluationReport(name)).results
  } catch (e) {
    error.value = errorMessage(e)
  }
}

const run = async () => {
  busy.value = true
  error.value = ''
  try {
    notice.value = (await studySmartAdminApi.runEvaluation()).message
  } catch (e) {
    error.value = errorMessage(e)
  } finally {
    busy.value = false
  }
}

// Plain-language verdicts, derived from the numbers, so the screen never claims more than the data shows.
const verdicts = computed(() => {
  if (!results.value) return []
  const r = results.value
  return [
    { ok: r.knapsack.dp_matches_brute_force === r.knapsack.instances, text: `Knapsack DP matched brute force on ${r.knapsack.dp_matches_brute_force} of ${r.knapsack.instances} instances.` },
    { ok: r.deadlines.edf.missed_tasks <= r.deadlines.fifo.missed_tasks, text: r.deadlines.edf.missed_tasks <= r.deadlines.fifo.missed_tasks ? 'EDF missed no more tasks than FIFO in this run.' : `EDF missed more tasks than FIFO in this run (${r.deadlines.edf.missed_tasks} against ${r.deadlines.fifo.missed_tasks}).` },
    { ok: r.mastery.mae.ewma <= r.mastery.mae.cumulative_mean, text: r.mastery.mae.ewma <= r.mastery.mae.cumulative_mean ? 'EWMA predicted quiz scores better than the cumulative mean.' : 'The cumulative mean predicted quiz scores better than EWMA in this run.' },
    { ok: r.retrieval.precision_at_5.tfidf_cosine >= r.retrieval.precision_at_5.keyword_overlap, text: r.retrieval.precision_at_5.tfidf_cosine >= r.retrieval.precision_at_5.keyword_overlap ? 'TF-IDF ranking matched or beat keyword overlap.' : 'Keyword overlap matched or beat TF-IDF in this run.' },
  ]
})

onMounted(load)
</script>

<template>
  <div>
    <div class="d-flex flex-wrap align-center mb-4 ga-2">
      <h1 class="text-h5">Evaluation</h1>
      <v-spacer />
      <v-btn color="primary" variant="tonal" prepend-icon="ri-play-line" :loading="busy" @click="run">Run evaluation</v-btn>
    </div>
    <p class="text-body-2 text-medium-emphasis mb-4">Planner against baselines on synthetic data (spec §13). Every result is shown, including where a baseline does as well or better. These do not measure learning gains.</p>
    <v-alert v-if="error" type="error" variant="tonal" class="mb-4" closable @click:close="error = ''">{{ error }}</v-alert>
    <v-alert v-if="notice" type="info" variant="tonal" class="mb-4" closable @click:close="notice = ''">{{ notice }}</v-alert>

    <v-row>
      <v-col cols="12" md="3">
        <v-card rounded="lg" variant="outlined">
          <v-list density="compact" nav>
            <v-list-item v-for="rep in reports" :key="rep.name" :title="rep.name.replace('evaluation-', '')" :subtitle="new Date(rep.created_at).toLocaleString()" :active="selected === rep.name" @click="open(rep.name)" />
            <v-list-item v-if="reports.length === 0" title="No reports yet" subtitle="Run an evaluation to create one." />
          </v-list>
        </v-card>
      </v-col>

      <v-col cols="12" md="9">
        <template v-if="results">
          <v-card rounded="lg" variant="outlined" class="pa-4 mb-4">
            <div class="text-subtitle-2 mb-2">What this run shows</div>
            <div v-for="v in verdicts" :key="v.text" class="d-flex align-center ga-2 mb-1">
              <v-icon :icon="v.ok ? 'ri-checkbox-circle-line' : 'ri-error-warning-line'" :color="v.ok ? 'success' : 'warning'" />
              <span class="text-body-2">{{ v.text }}</span>
            </div>
          </v-card>

          <v-card rounded="lg" variant="outlined" class="pa-4 mb-4">
            <v-card-title class="px-0">1. Knapsack against greedy</v-card-title>
            <v-table density="compact">
              <tbody>
                <tr><td>DP equals brute force</td><td class="text-right">{{ results.knapsack.dp_matches_brute_force }} / {{ results.knapsack.instances }}</td></tr>
                <tr><td>Greedy below optimum</td><td class="text-right">{{ results.knapsack.greedy_below_optimum_percent }}%</td></tr>
                <tr><td>Greedy, mean share of optimum</td><td class="text-right">{{ results.knapsack.greedy_mean_percent_of_optimum }}%</td></tr>
                <tr><td>100 candidates: DP / greedy (ms)</td><td class="text-right">{{ results.knapsack.large_instance_ms.dp }} / {{ results.knapsack.large_instance_ms.greedy }}</td></tr>
              </tbody>
            </v-table>
          </v-card>

          <v-card rounded="lg" variant="outlined" class="pa-4 mb-4">
            <v-card-title class="px-0">2. Deadlines: tasks missed</v-card-title>
            <v-table density="compact">
              <thead><tr><th>Strategy</th><th class="text-right">Missed</th><th class="text-right">Minutes late</th></tr></thead>
              <tbody>
                <tr><td>EDF (specified)</td><td class="text-right">{{ results.deadlines.edf.missed_tasks }}</td><td class="text-right">{{ results.deadlines.edf.late_minutes }}</td></tr>
                <tr><td>FIFO</td><td class="text-right">{{ results.deadlines.fifo.missed_tasks }}</td><td class="text-right">{{ results.deadlines.fifo.late_minutes }}</td></tr>
                <tr v-if="results.deadlines.edf_fill"><td>Variant: EDF with spare time filled (not in spec)</td><td class="text-right">{{ results.deadlines.edf_fill.missed_tasks }}</td><td class="text-right">{{ results.deadlines.edf_fill.late_minutes }}</td></tr>
              </tbody>
            </v-table>
          </v-card>

          <v-card rounded="lg" variant="outlined" class="pa-4 mb-4">
            <v-card-title class="px-0">2b. Urgency horizon (chosen on tuning profiles, reported on held-out)</v-card-title>
            <p class="text-body-2 mb-2">Chosen horizon: <strong>{{ results.horizon.chosen_horizon }} days</strong> (default {{ results.horizon.default_horizon }}).</p>
            <v-table density="compact">
              <tbody>
                <tr><td>EDF, default horizon (held out)</td><td class="text-right">{{ results.horizon.held_out.default_edf.missed_tasks }} missed</td></tr>
                <tr><td>EDF, chosen horizon (held out)</td><td class="text-right">{{ results.horizon.held_out.chosen_edf.missed_tasks }} missed</td></tr>
                <tr><td>FIFO (held out)</td><td class="text-right">{{ results.horizon.held_out.fifo.missed_tasks }} missed</td></tr>
              </tbody>
            </v-table>
          </v-card>

          <v-card rounded="lg" variant="outlined" class="pa-4 mb-4">
            <v-card-title class="px-0">3. Mastery prediction (next quiz score)</v-card-title>
            <v-table density="compact">
              <tbody>
                <tr><td>EWMA, α = 0.40 (project estimator)</td><td class="text-right">{{ results.mastery.mae.ewma }} points</td></tr>
                <tr><td>Cumulative mean</td><td class="text-right">{{ results.mastery.mae.cumulative_mean }} points</td></tr>
                <tr><td>Last score</td><td class="text-right">{{ results.mastery.mae.last_score }} points</td></tr>
              </tbody>
            </v-table>
          </v-card>

          <v-card rounded="lg" variant="outlined" class="pa-4">
            <v-card-title class="px-0">4. Resource retrieval: precision at 5</v-card-title>
            <v-table density="compact">
              <tbody>
                <tr><td>Keyword overlap (baseline)</td><td class="text-right">{{ pct(results.retrieval.precision_at_5.keyword_overlap) }} · covers {{ results.retrieval.coverage.keyword_overlap }}%</td></tr>
                <tr><td>TF-IDF and cosine (project)</td><td class="text-right">{{ pct(results.retrieval.precision_at_5.tfidf_cosine) }} · covers {{ results.retrieval.coverage.tfidf_cosine }}%</td></tr>
              </tbody>
            </v-table>
          </v-card>
        </template>
        <v-empty-state v-else headline="No report selected" text="Pick a report on the left, or run a new evaluation." />
      </v-col>
    </v-row>
  </div>
</template>
