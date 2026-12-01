<script setup lang="ts">
import { onMounted, reactive, ref } from 'vue'
import { studySmartAdminApi } from '../api/studySmartAdminApi'
import { errorMessage } from '../api/client'
import type { AlgorithmConfig } from '../api/types'

const configs = ref<AlgorithmConfig[]>([])
const error = ref('')
const notice = ref('')
const saving = ref(false)
const form = reactive({
  version: '',
  activate: false,
  alpha: 0.4,
  developing_threshold: 60,
  mastered_threshold: 80,
  share: 0.25,
  minutes_per_card: 2,
})

const headers = [
  { title: 'Version', key: 'version' },
  { title: 'α (EWMA)', key: 'alpha', align: 'end' as const },
  { title: 'Developing ≥', key: 'dev', align: 'end' as const },
  { title: 'Mastered ≥', key: 'mast', align: 'end' as const },
  { title: 'Revision share', key: 'share', align: 'end' as const },
  { title: 'Min/card', key: 'mpc', align: 'end' as const },
  { title: 'Status', key: 'status' },
  { title: '', key: 'actions', sortable: false, align: 'end' as const },
]

const load = async () => {
  try {
    configs.value = (await studySmartAdminApi.algorithmConfigs()).data
  } catch (e) {
    error.value = errorMessage(e)
  }
}

const create = async () => {
  saving.value = true
  error.value = ''
  notice.value = ''
  try {
    await studySmartAdminApi.createAlgorithmConfig({
      version: form.version,
      activate: form.activate,
      config: {
        mastery: { alpha: Number(form.alpha), developing_threshold: Number(form.developing_threshold), mastered_threshold: Number(form.mastered_threshold) },
        revision: { share: Number(form.share), minutes_per_card: Number(form.minutes_per_card) },
      },
    })
    notice.value = `Saved configuration ${form.version}. New plans and assessments use the active version; history keeps its original version.`
    form.version = ''
    await load()
  } catch (e) {
    error.value = errorMessage(e)
  } finally {
    saving.value = false
  }
}

const activate = async (c: AlgorithmConfig) => {
  try {
    await studySmartAdminApi.activateAlgorithmConfig(c.id)
    await load()
  } catch (e) {
    error.value = errorMessage(e)
  }
}

onMounted(load)
</script>

<template>
  <div>
    <h1 class="text-h5 mb-1">Algorithm configuration</h1>
    <p class="text-body-2 text-medium-emphasis mb-4">
      These are proposed project defaults. Each plan records the configuration version it used, so changes never rewrite past plans or evidence.
    </p>
    <v-alert v-if="error" type="error" variant="tonal" class="mb-4" closable @click:close="error = ''">{{ error }}</v-alert>
    <v-alert v-if="notice" type="success" variant="tonal" class="mb-4" closable @click:close="notice = ''">{{ notice }}</v-alert>

    <v-card rounded="lg" variant="outlined" class="mb-6">
      <v-data-table :headers="headers" :items="configs" item-value="id" hover>
        <template #item.alpha="{ item }">{{ item.config.mastery.alpha }}</template>
        <template #item.dev="{ item }">{{ item.config.mastery.developing_threshold }}</template>
        <template #item.mast="{ item }">{{ item.config.mastery.mastered_threshold }}</template>
        <template #item.share="{ item }">{{ item.config.revision.share }}</template>
        <template #item.mpc="{ item }">{{ item.config.revision.minutes_per_card }}</template>
        <template #item.status="{ item }">
          <v-chip size="small" :color="item.is_active ? 'success' : 'default'" variant="tonal">{{ item.is_active ? 'Active' : 'Inactive' }}</v-chip>
        </template>
        <template #item.actions="{ item }">
          <v-btn v-if="!item.is_active" size="small" variant="text" @click="activate(item)">Activate</v-btn>
        </template>
      </v-data-table>
    </v-card>

    <v-card rounded="lg" variant="outlined" class="pa-4">
      <v-card-title class="px-0">New configuration version</v-card-title>
      <v-row dense>
        <v-col cols="12" md="3"><v-text-field v-model="form.version" label="Version (e.g. v1.1)" /></v-col>
        <v-col cols="6" md="2"><v-text-field v-model.number="form.alpha" type="number" step="0.05" min="0.01" max="1" label="α (0–1)" /></v-col>
        <v-col cols="6" md="2"><v-text-field v-model.number="form.developing_threshold" type="number" label="Developing ≥" /></v-col>
        <v-col cols="6" md="2"><v-text-field v-model.number="form.mastered_threshold" type="number" label="Mastered ≥" /></v-col>
        <v-col cols="6" md="1"><v-text-field v-model.number="form.share" type="number" step="0.05" min="0" max="1" label="Revision share" /></v-col>
        <v-col cols="6" md="2"><v-text-field v-model.number="form.minutes_per_card" type="number" min="1" max="30" label="Min per card" /></v-col>
      </v-row>
      <v-switch v-model="form.activate" label="Activate immediately" color="primary" hide-details class="mb-2" />
      <v-btn color="primary" :loading="saving" :disabled="!form.version" @click="create">Save configuration</v-btn>
    </v-card>
  </div>
</template>
