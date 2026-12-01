<script setup lang="ts">
import { onMounted, reactive, ref } from 'vue'
import { studySmartAdminApi } from '../api/studySmartAdminApi'
import { errorMessage } from '../api/client'
import type { TestimonialRow } from '../api/types'
import { useFeedback } from '../composables/useFeedback'

const { confirm } = useFeedback()

const rows = ref<TestimonialRow[]>([])
const error = ref('')
const notice = ref('')
const dialog = ref(false)
const saving = ref(false)
const form = reactive({ id: null as number | null, name: '', role: '', description: '', image_url: '', rating: 5, position: 0, is_active: true })

const load = async () => {
  try {
    rows.value = (await studySmartAdminApi.testimonials()).data
  } catch (e) {
    error.value = errorMessage(e)
  }
}

const open = (t?: TestimonialRow) => {
  Object.assign(form, t
    ? { id: t.id, name: t.name, role: t.role ?? '', description: t.description, image_url: t.image_url ?? '', rating: t.rating, position: t.position, is_active: t.is_active }
    : { id: null, name: '', role: '', description: '', image_url: '', rating: 5, position: rows.value.length, is_active: true })
  dialog.value = true
}

const save = async () => {
  saving.value = true
  error.value = ''
  try {
    await studySmartAdminApi.saveTestimonial(form.id, {
      name: form.name, role: form.role || null, description: form.description, image_url: form.image_url || null,
      rating: Number(form.rating), position: Number(form.position), is_active: form.is_active,
    })
    notice.value = 'Testimonial saved.'
    dialog.value = false
    await load()
  } catch (e) {
    error.value = errorMessage(e)
  } finally {
    saving.value = false
  }
}

const remove = async (t: TestimonialRow) => {
  if (!(await confirm({ title: `Delete the testimonial from ${t.name}?`, confirmText: 'Delete' }))) return
  notice.value = (await studySmartAdminApi.deleteTestimonial(t.id)).message
  await load()
}

onMounted(load)
</script>

<template>
  <div>
    <div class="d-flex align-center mb-4">
      <h1 class="text-h5">Testimonials</h1>
      <v-spacer />
      <v-btn color="primary" prepend-icon="ri-add-line" @click="open()">New testimonial</v-btn>
    </div>
    <p class="text-body-2 text-medium-emphasis mb-4">Active testimonials appear on the landing page, in position order.</p>
    <v-alert v-if="error" type="error" variant="tonal" class="mb-4" closable @click:close="error = ''">{{ error }}</v-alert>
    <v-alert v-if="notice" type="success" variant="tonal" class="mb-4" closable @click:close="notice = ''">{{ notice }}</v-alert>

    <v-card rounded="lg" variant="outlined">
      <v-table density="comfortable">
        <thead><tr><th>Name</th><th>Role</th><th>Rating</th><th class="text-right">Position</th><th>Active</th><th /></tr></thead>
        <tbody>
          <tr v-for="t in rows" :key="t.id">
            <td>{{ t.name }}</td>
            <td>{{ t.role ?? '—' }}</td>
            <td>{{ '★'.repeat(t.rating) }}</td>
            <td class="text-right">{{ t.position }}</td>
            <td>{{ t.is_active ? 'Yes' : 'No' }}</td>
            <td class="text-right">
              <v-btn icon="ri-pencil-line" variant="text" size="small" @click="open(t)" />
              <v-btn icon="ri-delete-bin-line" variant="text" size="small" color="error" @click="remove(t)" />
            </td>
          </tr>
          <tr v-if="rows.length === 0"><td colspan="6" class="text-medium-emphasis">No testimonials yet.</td></tr>
        </tbody>
      </v-table>
    </v-card>

    <v-dialog v-model="dialog" max-width="640">
      <v-card rounded="lg">
        <v-card-title class="pa-4">{{ form.id ? 'Edit testimonial' : 'New testimonial' }}</v-card-title>
        <v-card-text>
          <v-row dense>
            <v-col cols="12" sm="6"><v-text-field v-model="form.name" label="Name" /></v-col>
            <v-col cols="12" sm="6"><v-text-field v-model="form.role" label="Role (e.g. BCA 3rd semester)" /></v-col>
          </v-row>
          <v-textarea v-model="form.description" label="Testimonial" rows="4" auto-grow />
          <v-text-field v-model="form.image_url" label="Photo URL (optional)" />
          <v-row dense>
            <v-col cols="12" sm="6"><v-select v-model="form.rating" :items="[1, 2, 3, 4, 5]" label="Rating" /></v-col>
            <v-col cols="12" sm="6"><v-text-field v-model.number="form.position" type="number" min="0" label="Position" /></v-col>
          </v-row>
          <v-switch v-model="form.is_active" label="Shown on the site" color="primary" hide-details />
        </v-card-text>
        <v-card-actions class="pa-4"><v-spacer /><v-btn variant="text" @click="dialog = false">Cancel</v-btn><v-btn color="primary" :loading="saving" :disabled="!form.name || !form.description" @click="save">Save</v-btn></v-card-actions>
      </v-card>
    </v-dialog>
  </div>
</template>
