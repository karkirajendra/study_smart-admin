<script setup lang="ts">
import { onMounted, ref, watch } from 'vue'
import { studySmartAdminApi } from '../api/studySmartAdminApi'
import { errorMessage } from '../api/client'
import type { StudentRow } from '../api/types'
import { useFeedback } from '../composables/useFeedback'

/** Students, with support sign-in: open the student app as that student, for support, with every use audited. */
const rows = ref<StudentRow[]>([])
const page = ref(1)
const lastPage = ref(1)
const total = ref(0)
const loading = ref(false)
const error = ref('')
const opening = ref<number | null>(null)
const { notify, confirm } = useFeedback()

const headers = [
  { title: 'Student', key: 'name' },
  { title: 'Subjects selected', key: 'subjects_selected', align: 'end' as const },
  { title: 'Joined', key: 'created_at' },
  { title: '', key: 'actions', sortable: false, align: 'end' as const },
]

const initials = (name: string) => name.split(' ').map(p => p[0]).join('').slice(0, 2).toUpperCase()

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

/** Asks the server for a two-minute link, then opens it in a new tab. */
const signInAs = async (student: StudentRow) => {
  const ok = await confirm({
    title: `Sign in as ${student.name}?`,
    text: 'The student app opens as this student for support. You can only change their password or two-factor sign-in through the student, not here. Every use is recorded in the audit log.',
    confirmText: 'Continue',
    color: 'primary',
  })
  if (!ok) return
  opening.value = student.id
  try {
    const res = await studySmartAdminApi.studentSignInLink(student.id)
    window.open(res.url, '_blank', 'noopener')
    notify(`Link ready. It works for ${res.expires_in_minutes} minutes and can be used once.`, 'info')
  } catch (e) {
    notify(errorMessage(e), 'error')
  } finally {
    opening.value = null
  }
}

onMounted(load)
watch(page, load)
</script>

<template>
  <div>
    <div class="d-flex flex-wrap align-center ga-3 mb-4">
      <div>
        <h1 class="text-h5 font-weight-bold">Students</h1>
        <p class="text-body-2 text-medium-emphasis mb-0">{{ total }} registered students. Personal study records are not shown here.</p>
      </div>
    </div>
    <v-alert v-if="error" type="error" variant="tonal" class="mb-4">{{ error }}</v-alert>

    <v-card rounded="xl" variant="outlined">
      <v-data-table-server
        :headers="headers"
        :items="rows"
        :items-length="total"
        :loading="loading"
        :items-per-page="25"
        hide-default-footer
        item-value="id"
      >
        <template #item.name="{ item }">
          <div class="d-flex align-center ga-3 py-2">
            <v-avatar color="primary" variant="tonal" size="36"><span class="text-caption font-weight-bold">{{ initials(item.name) }}</span></v-avatar>
            <div>
              <div class="font-weight-medium">{{ item.name }}</div>
              <div class="text-caption text-medium-emphasis">{{ item.email }}</div>
            </div>
          </div>
        </template>
        <template #item.created_at="{ item }">{{ new Date(item.created_at).toLocaleDateString() }}</template>
        <template #item.actions="{ item }">
          <v-btn
            size="small"
            variant="tonal"
            color="primary"
            class="text-none"
            prepend-icon="ri-user-shared-line"
            :loading="opening === item.id"
            :aria-label="`Sign in as ${item.name}`"
            @click="signInAs(item)"
          >
            Sign in as
          </v-btn>
        </template>
        <template #bottom>
          <div class="d-flex justify-end align-center pa-3">
            <v-pagination v-model="page" :length="lastPage" :total-visible="5" />
          </div>
        </template>
      </v-data-table-server>
    </v-card>
  </div>
</template>
