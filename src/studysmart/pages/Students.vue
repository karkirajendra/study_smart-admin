<script setup lang="ts">
import { onMounted, ref, watch } from 'vue'
import { studySmartAdminApi } from '../api/studySmartAdminApi'
import { errorMessage } from '../api/client'
import type { StudentRow } from '../api/types'

const rows = ref<StudentRow[]>([])
const page = ref(1)
const lastPage = ref(1)
const total = ref(0)
const loading = ref(false)
const error = ref('')

const headers = [
  { title: 'Name', key: 'name' },
  { title: 'Email', key: 'email' },
  { title: 'Subjects selected', key: 'subjects_selected', align: 'end' as const },
  { title: 'Joined', key: 'created_at' },
]

const load = async () => {
  loading.value = true
  try {
    const res = await studySmartAdminApi.students(page.value)
    rows.value = res.data
    lastPage.value = res.last_page
    total.value = res.total
  } catch (e) {
    error.value = errorMessage(e)
  } finally {
    loading.value = false
  }
}

onMounted(load)
watch(page, load)
</script>

<template>
  <div>
    <h1 class="text-h5 mb-1">Students</h1>
    <p class="text-body-2 text-medium-emphasis mb-4">{{ total }} registered students. Personal study records are not shown here.</p>
    <v-alert v-if="error" type="error" variant="tonal" class="mb-4">{{ error }}</v-alert>
    <v-card rounded="lg" variant="outlined">
      <v-data-table-server
        :headers="headers"
        :items="rows"
        :items-length="total"
        :loading="loading"
        :items-per-page="25"
        hide-default-footer
        item-value="id"
      >
        <template #bottom>
          <div class="d-flex justify-end align-center pa-3">
            <v-pagination v-model="page" :length="lastPage" :total-visible="5" />
          </div>
        </template>
        <template #item.created_at="{ item }">{{ new Date(item.created_at).toLocaleDateString() }}</template>
      </v-data-table-server>
    </v-card>
  </div>
</template>
