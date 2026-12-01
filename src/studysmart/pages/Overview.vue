<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { studySmartAdminApi } from '../api/studySmartAdminApi'
import { errorMessage, studySmartSession } from '../api/client'
import type { AdminDashboard } from '../api/types'

/**
 * Admin overview. One clear sequence: greeting, anything that needs attention, the headline figures, activity and
 * set-up progress, then recent items. Less is shown at once; each panel links to where the work is done.
 */
type Overview = AdminDashboard & { subjects: number; topics: number; students: number; questions: number; flashcards: number; study_plans: number }
const data = ref<Overview | null>(null)
const error = ref('')
const loading = ref(true)

const user = studySmartSession.getUser()
const hello = (() => { const h = new Date().getHours(); return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening' })()
const today = new Date().toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })

onMounted(async () => {
  try {
    data.value = (await studySmartAdminApi.overview()).data
  } catch (e) {
    error.value = errorMessage(e)
  } finally {
    loading.value = false
  }
})

const completedTotal = computed(() => (data.value?.activity ?? []).reduce((s, d) => s + d.completed, 0))
const maxBar = computed(() => Math.max(1, ...(data.value?.activity ?? []).map(d => Math.max(d.completed, d.signups))))
const setupDone = computed(() => (data.value?.checklist ?? []).filter(c => c.done).length)
const setupTotal = computed(() => data.value?.checklist.length ?? 0)
const setupPercent = computed(() => (setupTotal.value ? Math.round((setupDone.value / setupTotal.value) * 100) : 0))

/** Things that need someone to act on them, shown as a single strip. */
const attention = computed(() => {
  const d = data.value
  if (!d) return []
  const items: { text: string; to: string; icon: string; color: string }[] = []
  if (d.messages_new > 0) items.push({ text: `${d.messages_new} new message${d.messages_new === 1 ? '' : 's'}`, to: '/studysmart/messages', icon: 'ri-inbox-line', color: 'primary' })
  if (d.mail.failed_7d > 0) items.push({ text: `${d.mail.failed_7d} email${d.mail.failed_7d === 1 ? '' : 's'} failed this week`, to: '/studysmart/mail-log', icon: 'ri-error-warning-line', color: 'error' })
  if (setupTotal.value - setupDone.value > 0) items.push({ text: `${setupTotal.value - setupDone.value} set-up step${setupTotal.value - setupDone.value === 1 ? '' : 's'} to finish`, to: '/studysmart/settings', icon: 'ri-checkbox-circle-line', color: 'warning' })

  return items
})

const figures = computed(() => {
  const d = data.value
  if (!d) return []

  return [
    { label: 'Active students', hint: 'Studied in the last 7 days', value: d.students_active_7d, sub: `${d.students_new_7d} joined this week`, icon: 'ri-user-3-line', color: 'primary', to: '/studysmart/students' },
    { label: 'Study items completed', hint: 'Last 14 days, all students', value: completedTotal.value, sub: 'Finished plan items', icon: 'ri-check-double-line', color: 'success', to: '/studysmart/evaluation' },
    { label: 'Emails sent', hint: 'Last 7 days', value: d.mail.sent_7d, sub: d.mail.failed_7d ? `${d.mail.failed_7d} failed` : 'No failures', icon: 'ri-mail-send-line', color: d.mail.failed_7d ? 'error' : 'info', to: '/studysmart/mail-log' },
    { label: 'Published articles', hint: 'Blog posts live on the site', value: d.content.blog_posts, sub: `${d.content.news} news updates live`, icon: 'ri-article-line', color: 'secondary', to: '/studysmart/content/blog_post' },
  ]
})

const quick = [
  { label: 'Write a post', to: '/studysmart/content/blog_post', icon: 'ri-quill-pen-line' },
  { label: 'Upload media', to: '/studysmart/media', icon: 'ri-upload-cloud-2-line' },
  { label: 'Edit site settings', to: '/studysmart/settings', icon: 'ri-palette-line' },
]

const dayLabel = (d: string) => new Date(d + 'T00:00:00').toLocaleDateString(undefined, { weekday: 'short', day: 'numeric' })
const when = (v: string | null) => (v ? new Date(v).toLocaleString(undefined, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : '—')
</script>

<template>
  <div class="overview">
    <!-- Greeting -->
    <section class="hero pa-6 pa-md-8 mb-6">
      <div class="d-flex flex-wrap align-center ga-6">
        <div class="flex-grow-1" style="min-width: 240px">
          <div class="text-body-2 hero-muted mb-1">{{ today }}</div>
          <h1 class="hero-title font-weight-bold mb-2">{{ hello }}, {{ user?.name ?? 'there' }}</h1>
          <p class="hero-muted mb-0">Here is how StudySmart is doing today, and what needs your attention.</p>
        </div>
        <div class="d-flex flex-wrap ga-2">
          <v-btn v-for="q in quick" :key="q.to" :to="q.to" variant="flat" color="white" rounded="lg" class="text-none hero-btn" :prepend-icon="q.icon">{{ q.label }}</v-btn>
        </div>
      </div>
    </section>

    <v-alert v-if="error" type="error" variant="tonal" rounded="lg" class="mb-6">{{ error }}</v-alert>
    <v-progress-linear v-if="loading" indeterminate color="primary" rounded class="mb-6" />

    <template v-if="data">
      <!-- Needs attention -->
      <div v-if="attention.length" class="attention d-flex flex-wrap ga-2 mb-6" role="status" aria-label="Needs attention">
        <v-chip v-for="a in attention" :key="a.text" :to="a.to" :color="a.color" variant="tonal" size="large" :prepend-icon="a.icon" class="font-weight-medium">
          {{ a.text }}
        </v-chip>
      </div>

      <!-- Headline figures -->
      <v-row>
        <v-col v-for="f in figures" :key="f.label" cols="12" sm="6" lg="3">
          <v-card :to="f.to" rounded="xl" variant="flat" class="figure pa-5 h-100" border>
            <div class="d-flex align-center ga-3 mb-4">
              <v-avatar :color="f.color" variant="tonal" size="42" rounded="lg"><v-icon :icon="f.icon" /></v-avatar>
              <div style="min-width: 0">
                <div class="text-body-2 font-weight-semibold">{{ f.label }}</div>
                <div class="text-caption text-medium-emphasis">{{ f.hint }}</div>
              </div>
            </div>
            <div class="ss-stat-value">{{ f.value }}</div>
            <div class="text-body-2 text-medium-emphasis mt-1" :class="f.color === 'error' ? 'text-error' : ''">{{ f.sub }}</div>
          </v-card>
        </v-col>
      </v-row>

      <!-- Activity and set-up -->
      <v-row class="mt-1">
        <v-col cols="12" lg="8">
          <v-card rounded="xl" variant="flat" border class="pa-6 h-100">
            <div class="d-flex flex-wrap align-start ga-3 mb-5">
              <div>
                <div class="text-subtitle-1 font-weight-bold">Activity</div>
                <div class="text-body-2 text-medium-emphasis">Study completed and new sign-ups, each day for two weeks</div>
              </div>
              <v-spacer />
              <div class="d-flex ga-4 text-body-2 text-medium-emphasis">
                <span class="d-flex align-center ga-2"><span class="legend-dot legend-blue" /> Completed</span>
                <span class="d-flex align-center ga-2"><span class="legend-dot legend-green" /> Sign-ups</span>
              </div>
            </div>
            <div class="chart">
              <div v-for="d in data.activity" :key="d.date" class="chart-col" :title="`${dayLabel(d.date)}: ${d.completed} completed, ${d.signups} sign-ups`">
                <div class="chart-bars">
                  <div class="chart-bar chart-blue" :style="{ height: (d.completed / maxBar) * 100 + '%' }" />
                  <div class="chart-bar chart-green" :style="{ height: (d.signups / maxBar) * 100 + '%' }" />
                </div>
                <div class="chart-label">{{ dayLabel(d.date) }}</div>
              </div>
            </div>
          </v-card>
        </v-col>

        <v-col cols="12" lg="4">
          <v-card rounded="xl" variant="flat" border class="pa-6 h-100">
            <div class="d-flex align-center mb-1">
              <div class="text-subtitle-1 font-weight-bold">Set-up</div>
              <v-spacer />
              <span class="text-body-2 font-weight-semibold" :class="setupPercent === 100 ? 'text-success' : 'text-medium-emphasis'">{{ setupPercent }}%</span>
            </div>
            <div class="text-body-2 text-medium-emphasis mb-4">{{ setupDone }} of {{ setupTotal }} steps done</div>
            <v-progress-linear :model-value="setupPercent" :color="setupPercent === 100 ? 'success' : 'primary'" rounded height="8" class="mb-5" aria-label="Set-up progress" />
            <div class="d-flex flex-column ga-3">
              <div v-for="c in data.checklist" :key="c.key" class="check-row d-flex align-start ga-3 pa-3 rounded-lg" :class="c.done ? 'check-done' : ''">
                <v-icon :icon="c.done ? 'ri-checkbox-circle-fill' : 'ri-checkbox-blank-circle-line'" :color="c.done ? 'success' : 'medium-emphasis'" size="20" class="mt-1" />
                <div style="min-width: 0">
                  <div class="text-body-2" :class="c.done ? 'text-medium-emphasis' : 'font-weight-semibold'">{{ c.label }}</div>
                  <div v-if="!c.done" class="text-caption text-medium-emphasis">{{ c.hint }}</div>
                </div>
              </div>
            </div>
          </v-card>
        </v-col>
      </v-row>

      <!-- Recent items -->
      <v-row class="mt-1">
        <v-col cols="12" md="4">
          <v-card rounded="xl" variant="flat" border class="h-100">
            <div class="pa-5 pb-2 d-flex align-center">
              <div class="text-subtitle-1 font-weight-bold">New students</div>
              <v-spacer />
              <v-btn :to="'/studysmart/students'" variant="text" size="small" class="text-none">View all</v-btn>
            </div>
            <v-list density="comfortable" class="px-3 pb-3">
              <v-list-item v-for="s in data.recent_students" :key="s.id" rounded="lg" :title="s.name" :subtitle="s.email">
                <template #prepend><v-avatar color="primary" variant="tonal" size="36"><span class="text-caption font-weight-bold">{{ s.name.charAt(0) }}</span></v-avatar></template>
                <template #append><span class="text-caption text-medium-emphasis">{{ when(s.created_at) }}</span></template>
              </v-list-item>
              <div v-if="data.recent_students.length === 0" class="text-body-2 text-medium-emphasis pa-4">No students yet.</div>
            </v-list>
          </v-card>
        </v-col>

        <v-col cols="12" md="4">
          <v-card rounded="xl" variant="flat" border class="h-100">
            <div class="pa-5 pb-2 d-flex align-center">
              <div class="text-subtitle-1 font-weight-bold">Latest messages</div>
              <v-spacer />
              <v-btn to="/studysmart/messages" variant="text" size="small" class="text-none">Open inbox</v-btn>
            </div>
            <v-list density="comfortable" class="px-3 pb-3">
              <v-list-item
                v-for="m in data.recent_messages"
                :key="m.id"
                rounded="lg"
                :title="m.subject ?? (m.kind === 'enquiry' ? 'Enquiry' : 'Job application')"
                :subtitle="m.name"
                to="/studysmart/messages"
              >
                <template #prepend><v-avatar :color="m.kind === 'enquiry' ? 'info' : 'secondary'" variant="tonal" size="36"><v-icon :icon="m.kind === 'enquiry' ? 'ri-question-line' : 'ri-briefcase-line'" size="18" /></v-avatar></template>
                <template #append><v-chip size="x-small" :color="m.status === 'new' ? 'primary' : 'default'" variant="tonal">{{ m.status }}</v-chip></template>
              </v-list-item>
              <div v-if="data.recent_messages.length === 0" class="text-body-2 text-medium-emphasis pa-4">No messages yet.</div>
            </v-list>
          </v-card>
        </v-col>

        <v-col cols="12" md="4">
          <v-card rounded="xl" variant="flat" border class="h-100">
            <div class="pa-5 pb-2 d-flex align-center">
              <div class="text-subtitle-1 font-weight-bold">Recent changes</div>
              <v-spacer />
              <v-btn to="/studysmart/audit" variant="text" size="small" class="text-none">Audit log</v-btn>
            </div>
            <div class="px-5 pb-5">
              <div v-for="(a, i) in data.recent_activity" :key="i" class="activity-row d-flex justify-space-between align-start ga-3 py-3">
                <div style="min-width: 0">
                  <div class="text-body-2 font-weight-semibold text-truncate">{{ a.actor }}</div>
                  <div class="text-caption text-medium-emphasis text-truncate">{{ a.action }}</div>
                </div>
                <span class="text-caption text-medium-emphasis text-no-wrap">{{ when(a.created_at) }}</span>
              </div>
              <div v-if="data.recent_activity.length === 0" class="text-body-2 text-medium-emphasis">Nothing recorded yet.</div>
            </div>
          </v-card>
        </v-col>
      </v-row>
    </template>
  </div>
</template>

<style scoped>
.hero {
  border-radius: 20px;
  background:
    radial-gradient(600px 240px at 100% 0%, rgb(255 255 255 / 18%), transparent 60%),
    linear-gradient(135deg, rgb(var(--v-theme-primary)), rgb(var(--v-theme-primary), 0.78));
  color: #fff;
  box-shadow: 0 18px 40px rgb(var(--v-theme-primary), 0.25);
}
.hero-title {
  font-family: var(--ss-font-display, inherit);
  font-size: clamp(1.6rem, 3vw, 2.1rem);
  line-height: 1.2;
  color: #fff;
}
.hero-muted {
  color: rgb(255 255 255 / 84%);
}
.hero-btn {
  color: rgb(var(--v-theme-primary)) !important;
}
.figure {
  transition: transform 0.18s ease, box-shadow 0.18s ease;
}
.figure:hover {
  transform: translateY(-2px);
  box-shadow: 0 10px 28px rgb(15 23 42 / 10%);
}
.attention :deep(.v-chip) {
  cursor: pointer;
}
.chart {
  display: grid;
  grid-template-columns: repeat(14, minmax(0, 1fr));
  gap: 8px;
  align-items: end;
  height: 240px;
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
  width: 42%;
  min-height: 3px;
  border-radius: 6px 6px 2px 2px;
}
.chart-blue {
  background: rgb(var(--v-theme-primary));
}
.chart-green {
  background: rgb(var(--v-theme-success));
}
.chart-label {
  font-size: 0.7rem;
  color: rgb(var(--v-theme-on-surface), 0.6);
  margin-top: 8px;
  white-space: nowrap;
}
.legend-dot {
  display: inline-block;
  width: 10px;
  height: 10px;
  border-radius: 3px;
}
.legend-blue {
  background: rgb(var(--v-theme-primary));
}
.legend-green {
  background: rgb(var(--v-theme-success));
}
.check-row {
  border: 1px solid rgb(var(--v-theme-on-surface), 0.07);
}
.check-done {
  background: rgb(var(--v-theme-success), 0.05);
  border-color: rgb(var(--v-theme-success), 0.2);
}
.activity-row + .activity-row {
  border-top: 1px solid rgb(var(--v-theme-on-surface), 0.06);
}
</style>
