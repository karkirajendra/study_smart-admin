<script setup lang="ts">
import { onMounted, reactive, ref, watch } from 'vue'
import { studySmartAdminApi } from '../api/studySmartAdminApi'
import { errorMessage } from '../api/client'
import type { StudentRow } from '../api/types'
import type { DataHeader } from '@/components/DataTable.vue'
import { useFeedback } from '../composables/useFeedback'

/** Students: filter panel (search), the shared table with server paging, and support sign-in. */
const { notify, confirm } = useFeedback()
const rows = ref<StudentRow[]>([])
const total = ref(0)
const page = ref(1)
const pageSize = ref(10)
const loading = ref(false)
const opening = ref<number | null>(null)
const filter = reactive({ q: '', applied: '' })

const headers: DataHeader[] = [
  { key: 'name', title: 'Student', sortable: true },
  { key: 'subjects_selected', title: 'Subjects', align: 'end', width: '120px' },
  { key: 'created_at', title: 'Joined', sortable: true, width: '140px' },
  { key: 'actions', title: '', align: 'end', width: '170px' },
]

const load = async () => {
  loading.value = true
  try {
    const res = await studySmartAdminApi.students({ page: page.value, per_page: pageSize.value, q: filter.applied || undefined })
    rows.value = res.data
    total.value = res.total
  } catch (e) {
    notify(errorMessage(e), 'error')
  } finally {
    loading.value = false
  }
}

const initials = (name: string) => name.split(' ').map(p => p[0]).join('').slice(0, 2).toUpperCase()

/** Rows shaped for the shared table. The original row is kept under "raw" for the actions. */
const items = () => rows.value.map(s => ({
  id: s.id,
  name: `${s.name} · ${s.email}`,
  subjects_selected: s.subjects_selected,
  created_at: new Date(s.created_at).toLocaleDateString(),
  actions: '',
  raw: s,
}))

const search = () => { filter.applied = filter.q.trim(); page.value = 1; load() }
const reset = () => { filter.q = ''; search() }

/** Asks the server for a two-minute link, then opens it in a new tab. */
const signInAs = async (student: StudentRow) => {
  const ok = await confirm({
    title: `Sign in as ${student.name}?`,
    text: 'The student app opens as this student for support. You can only change their password or two-factor sign-in through the student, not here. Every use is recorded in the audit log.',
    confirmText: 'Continue',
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
watch(pageSize, () => { page.value = 1; load() })
</script>

<template>
  <div>
    <div class="d-flex flex-wrap align-center ga-3 mb-2">
      <div>
        <h1 class="text-h5 font-weight-bold">Students</h1>
        <p class="text-body-2 text-medium-emphasis mb-0">{{ total }} registered students. Personal study records are not shown here.</p>
      </div>
    </div>

    <v-card rounded="xl" variant="flat" border class="mt-5">
      <div class="pa-4">
        <SearchFilterPanel>
          <v-row dense class="pt-2">
            <v-col cols="12" md="8">
              <v-text-field
                v-model="filter.q"
                label="Search name or email"
                clearable
                variant="outlined"
                density="comfortable"
                prepend-inner-icon="ri-search-line"
                @keyup.enter="search"
              />
            </v-col>
            <v-col cols="12" md="4" class="d-flex align-center ga-2">
              <v-btn color="primary" class="text-none" prepend-icon="ri-search-line" :loading="loading" @click="search">Search</v-btn>
              <v-btn variant="text" class="text-none" @click="reset">Reset</v-btn>
            </v-col>
          </v-row>
        </SearchFilterPanel>
      </div>

      <DataTable
        :headers="headers"
        :items="items()"
        :total="total"
        :page="page"
        :page-size="pageSize"
        :loading="loading"
        empty-text="No students match this search"
        @update:page="(p: number) => (page = p)"
        @update:page-size="(s: number) => (pageSize = s)"
      >
        <template #cell.name="{ item }">
          <div class="d-flex align-center ga-3">
            <v-avatar color="primary" variant="tonal" size="36"><span class="text-caption font-weight-bold">{{ initials(String(item.name).split(' · ')[0]) }}</span></v-avatar>
            <div style="min-width: 0">
              <div class="font-weight-medium">{{ String(item.name).split(' · ')[0] }}</div>
              <div class="text-caption text-medium-emphasis text-truncate">{{ String(item.name).split(' · ')[1] }}</div>
            </div>
          </div>
        </template>
        <template #cell.actions="{ item }">
          <div class="d-flex justify-end">
            <v-btn
              size="small"
              variant="tonal"
              color="primary"
              class="text-none"
              prepend-icon="ri-user-shared-line"
              :loading="opening === item.id"
              :aria-label="`Sign in as ${(item.raw as StudentRow).name}`"
              @click="signInAs(item.raw as StudentRow)"
            >
              Sign in as
            </v-btn>
          </div>
        </template>
      </DataTable>
    </v-card>
  </div>
</template>
