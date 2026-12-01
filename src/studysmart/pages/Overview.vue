<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { studySmartAdminApi } from '../api/studySmartAdminApi'
import { errorMessage, studySmartSession } from '../api/client'
import type { AdminDashboard } from '../api/types'

/** Admin home: what is happening on the site, what needs attention, and where to go next. */
const data = ref<(AdminDashboard & { subjects: number; topics: number; students: number; assessment_attempts: number; flashcard_reviews: number; study_plans: number; questions: number; resources: number; flashcards: number }) | null>(null)
const error = ref('')
const loading = ref(true)
const user = studySmartSession.getUser()
const firstName = user?.name ?? 'there'
const hello = (() => { const h = new Date().getHours(); return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening' })()

onMounted(async () => {
  try {
    data.value = (await studySmartAdminApi.overview()).data
  } catch (e) {
    error.value = errorMessage(e)
  } finally {
    loading.value = false
  }
})

const maxBar = computed(() => Math.max(1, ...(data.value?.activity ?? []).map(d => Math.max(d.completed, d.signups))))
const done = computed(() => (data.value?.checklist ?? []).filter(c => c.done).length)
const total = computed(() => data.value?.checklist.length ?? 0)
const dayLabel = (d: string) => new Date(d + 'T00:00:00').toLocaleDateString(undefined, { day: 'numeric', month: 'short' })
const when = (v: string | null) => (v ? new Date(v).toLocaleString(undefined, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : '—')

const tiles = computed(() => {
  const d = data.value
  if (!d) return []

  return [
    { label: 'Active students (7 days)', value: d.students_active_7d, sub: `${d.students_new_7d} new this week`, icon: 'ri-group-line', color: 'primary', to: '/studysmart/students' },
    { label: 'New messages', value: d.messages_new, sub: `${d.applications_new} job application(s)`, icon: 'ri-inbox-line', color: 'info', to: '/studysmart/messages' },
    { label: 'Emails sent (7 days)', value: d.mail.sent_7d, sub: d.mail.failed_7d ? `${d.mail.failed_7d} failed` : 'No failures', icon: 'ri-mail-send-line', color: d.mail.failed_7d ? 'error' : 'success', to: '/studysmart/mail-log' },
    { label: 'Published blog posts', value: d.content.blog_posts, sub: `${d.content.news} news items live`, icon: 'ri-article-line', color: 'secondary', to: '/studysmart/content/blog_post' },
    { label: 'Topics in the course', value: d.topics, sub: `${d.content.subjects_published} subject(s) published`, icon: 'ri-node-tree', color: 'primary', to: '/studysmart/subjects' },
    { label: 'Study items completed (14 days)', value: d.activity.reduce((s, x) => s + x.completed, 0), sub: 'across all students', icon: 'ri-check-double-line', color: 'success', to: '/studysmart/evaluation' },
  ]
})

const quick = [
  { label: 'New blog post', to: '/studysmart/content/blog_post', icon: 'ri-quill-pen-line' },
  { label: 'Upload media', to: '/studysmart/media', icon: 'ri-upload-cloud-2-line' },
  { label: 'Site settings', to: '/studysmart/settings', icon: 'ri-palette-line' },
  { label: 'Email design', to: '/studysmart/emails', icon: 'ri-mail-line' },
  { label: 'Add a subject', to: '/studysmart/subjects', icon: 'ri-book-open-line' },
  { label: 'Review messages', to: '/studysmart/messages', icon: 'ri-inbox-line' },
]
</script>

<template>
  <div>
    <div class="d-flex flex-wrap align-center ga-3 mb-6">
      <div>
        <div class="text-body-2 text-medium-emphasis">{{ new Date().toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }) }}</div>
        <h1 class="text-h4 font-weight-bold">{{ hello }}, {{ firstName }}</h1>
      </div>
      <v-spacer />
      <div class="d-flex flex-wrap ga-2">
        <v-btn v-for="q in quick" :key="q.to" :to="q.to" variant="tonal" color="primary" size="default" rounded="lg" class="text-none" :prepend-icon="q.icon">{{ q.label }}</v-btn>
      </div>
    </div>

    <v-alert v-if="error" type="error" variant="tonal" class="mb-4">{{ error }}</v-alert>
    <v-progress-linear v-if="loading" indeterminate color="primary" rounded class="mb-6" />

    <template v-if="data">
      <!-- Headline numbers -->
      <v-row dense>
        <v-col v-for="t in tiles" :key="t.label" cols="12" sm="6" lg="4" xl="2">
          <v-card rounded="xl" variant="outlined" class="pa-4 h-100" :to="t.to" link>
            <div class="d-flex align-start ga-3 mb-3">
              <span class="text-body-2 text-medium-emphasis flex-grow-1" style="min-width: 0; line-height: 1.35">{{ t.label }}</span>
              <v-avatar :color="t.color" variant="tonal" size="34" class="flex-shrink-0"><v-icon :icon="t.icon" size="18" /></v-avatar>
            </div>
            <div class="ss-stat-value">{{ t.value }}</div>
            <div class="text-caption" :class="t.color === 'error' ? 'text-error' : 'text-medium-emphasis'">{{ t.sub }}</div>
          </v-card>
        </v-col>
      </v-row>

      <v-row class="mt-2">
        <!-- Activity chart -->
        <v-col cols="12" lg="8">
          <v-card rounded="xl" variant="outlined" class="pa-5 mb-6">
            <div class="d-flex flex-wrap align-center ga-3 mb-4">
              <div>
                <div class="text-subtitle-1 font-weight-bold">Activity, last 14 days</div>
                <div class="text-caption text-medium-emphasis">Study items completed by students, and new sign-ups</div>
              </div>
              <v-spacer />
              <div class="d-flex ga-3 text-caption">
                <span class="d-flex align-center ga-1"><span class="legend-dot bg-primary" /> Completed</span>
                <span class="d-flex align-center ga-1"><span class="legend-dot bg-success" /> Sign-ups</span>
              </div>
            </div>
            <div class="chart">
              <div v-for="d in data.activity" :key="d.date" class="chart-col" :title="`${dayLabel(d.date)}: ${d.completed} completed, ${d.signups} sign-ups`">
                <div class="chart-bars">
                  <div class="chart-bar bg-primary" :style="{ height: (d.completed / maxBar) * 100 + '%' }" />
                  <div class="chart-bar bg-success" :style="{ height: (d.signups / maxBar) * 100 + '%' }" />
                </div>
                <div class="chart-label">{{ dayLabel(d.date) }}</div>
              </div>
            </div>
          </v-card>

          <v-row>
            <v-col cols="12" md="6">
              <v-card rounded="xl" variant="outlined" class="h-100">
                <v-card-item><v-card-title class="font-weight-bold">Recent sign-ups</v-card-title></v-card-item>
                <v-list density="comfortable">
                  <v-list-item v-for="s in data.recent_students" :key="s.id" :title="s.name" :subtitle="s.email">
                    <template #append><span class="text-caption text-medium-emphasis">{{ when(s.created_at) }}</span></template>
                  </v-list-item>
                  <v-list-item v-if="data.recent_students.length === 0" title="No students yet" />
                </v-list>
                <v-card-actions><v-btn to="/studysmart/students" variant="text" class="text-none">All students</v-btn></v-card-actions>
              </v-card>
            </v-col>
            <v-col cols="12" md="6">
              <v-card rounded="xl" variant="outlined" class="h-100">
                <v-card-item><v-card-title class="font-weight-bold">Latest messages</v-card-title></v-card-item>
                <v-list density="comfortable">
                  <v-list-item
                    v-for="m in data.recent_messages"
                    :key="m.id"
                    :title="m.subject ?? (m.kind === 'enquiry' ? 'Enquiry' : 'Job application')"
                    :subtitle="m.name"
                    :prepend-icon="m.kind === 'enquiry' ? 'ri-question-line' : 'ri-briefcase-line'"
                    to="/studysmart/messages"
                  >
                    <template #append><v-chip size="x-small" :color="m.status === 'new' ? 'primary' : 'default'" variant="tonal">{{ m.status }}</v-chip></template>
                  </v-list-item>
                  <v-list-item v-if="data.recent_messages.length === 0" title="No messages yet" />
                </v-list>
              </v-card>
            </v-col>
          </v-row>
        </v-col>

        <!-- Side column -->
        <v-col cols="12" lg="4">
          <v-card rounded="xl" variant="outlined" class="pa-5 mb-6">
            <div class="d-flex align-center mb-2">
              <div class="text-subtitle-1 font-weight-bold">Set-up checklist</div>
              <v-spacer />
              <span class="text-caption text-medium-emphasis">{{ done }} of {{ total }}</span>
            </div>
            <v-progress-linear :model-value="total ? (done / total) * 100 : 0" color="success" rounded height="6" class="mb-4" aria-label="Set-up progress" />
            <div v-for="c in data.checklist" :key="c.key" class="d-flex align-start ga-3 mb-3">
              <v-icon :icon="c.done ? 'ri-checkbox-circle-fill' : 'ri-checkbox-blank-circle-line'" :color="c.done ? 'success' : 'default'" class="mt-1" />
              <div>
                <div class="text-body-2" :class="{ 'font-weight-medium': !c.done }">{{ c.label }}</div>
                <div v-if="!c.done" class="text-caption text-medium-emphasis">{{ c.hint }}</div>
              </div>
            </div>
          </v-card>

          <v-card rounded="xl" variant="outlined" class="pa-5 mb-6">
            <div class="text-subtitle-1 font-weight-bold mb-3">Content at a glance</div>
            <div class="d-flex flex-column ga-2 text-body-2">
              <div class="d-flex justify-space-between"><span>News and updates live</span><strong>{{ data.content.news }}</strong></div>
              <div class="d-flex justify-space-between"><span>Downloads live</span><strong>{{ data.content.downloads }}</strong></div>
              <div class="d-flex justify-space-between"><span>Open vacancies</span><strong>{{ data.content.vacancies }}</strong></div>
              <div class="d-flex justify-space-between"><span>Flashcards</span><strong>{{ data.flashcards }}</strong></div>
              <div class="d-flex justify-space-between"><span>Practice questions</span><strong>{{ data.questions }}</strong></div>
              <div class="d-flex justify-space-between"><span>Study plans generated</span><strong>{{ data.study_plans }}</strong></div>
            </div>
          </v-card>

          <v-card v-if="data.mail_failures.length" rounded="xl" variant="outlined" class="pa-5 mb-6" color="error">
            <div class="text-subtitle-1 font-weight-bold mb-2 text-error">Emails that failed</div>
            <div v-for="f in data.mail_failures" :key="f.id" class="text-body-2 mb-2">
              <strong>{{ f.template_key }}</strong> to {{ f.recipient }}<br>
              <span class="text-caption text-medium-emphasis">{{ f.error ?? 'No detail recorded' }}</span>
            </div>
            <v-btn to="/studysmart/mail-log" variant="text" size="small" class="text-none px-0">Open the mail log</v-btn>
          </v-card>

          <v-card rounded="xl" variant="outlined" class="pa-5">
            <div class="text-subtitle-1 font-weight-bold mb-2">Recent activity</div>
            <div v-for="(a, i) in data.recent_activity" :key="i" class="d-flex justify-space-between align-start ga-2 mb-3">
              <div style="min-width: 0">
                <div class="text-body-2 font-weight-medium">{{ a.actor }}</div>
                <div class="text-caption text-medium-emphasis text-truncate">{{ a.action }}</div>
              </div>
              <span class="text-caption text-medium-emphasis text-no-wrap">{{ when(a.created_at) }}</span>
            </div>
            <div v-if="data.recent_activity.length === 0" class="text-body-2 text-medium-emphasis">Nothing recorded yet.</div>
          </v-card>
        </v-col>
      </v-row>
    </template>
  </div>
</template>

<style scoped>
.chart {
  display: grid;
  grid-template-columns: repeat(14, minmax(0, 1fr));
  gap: 6px;
  align-items: end;
  height: 220px;
}
.chart-col {
  display: flex;
  flex-direction: column;
  align-items: center;
  height: 100%;
}
.chart-bars {
  flex: 1;
  width: 100%;
  display: flex;
  align-items: flex-end;
  justify-content: center;
  gap: 3px;
}
.chart-bar {
  width: 40%;
  min-height: 2px;
  border-radius: 6px 6px 0 0;
}
.chart-label {
  font-size: 0.68rem;
  color: rgb(var(--v-theme-on-surface), 0.6);
  margin-top: 6px;
  white-space: nowrap;
}
.legend-dot {
  display: inline-block;
  width: 10px;
  height: 10px;
  border-radius: 3px;
}
</style>
