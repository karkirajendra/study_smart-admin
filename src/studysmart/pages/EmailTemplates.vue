<script setup lang="ts">
import { onMounted, reactive, ref } from 'vue'
import { studySmartAdminApi } from '../api/studySmartAdminApi'
import { errorMessage } from '../api/client'
import type { EmailTemplateRow } from '../api/types'
import { useFeedback } from '../composables/useFeedback'

const { confirm } = useFeedback()

const rows = ref<EmailTemplateRow[]>([])
const error = ref('')
const notice = ref('')
const dialog = ref(false)
const saving = ref(false)
const preview = ref<{ subject: string; html: string } | null>(null)
const previewing = ref(false)
const showPreview = async () => {
  previewing.value = true
  try {
    preview.value = await studySmartAdminApi.emailPreview(form.key)
  } catch (e) {
    error.value = errorMessage(e)
  } finally {
    previewing.value = false
  }
}
const form = reactive({ key: '', name: '', subject: '', body: '', variables: [] as string[], is_active: true })

const placeholder = (name: string) => '{' + '{' + name + '}' + '}'

const load = async () => {
  try {
    rows.value = (await studySmartAdminApi.emailTemplates()).data
  } catch (e) {
    error.value = errorMessage(e)
  }
}

const edit = (row: EmailTemplateRow) => {
  preview.value = null
  Object.assign(form, { key: row.key, name: row.name, subject: row.subject, body: row.body, variables: row.variables, is_active: row.is_active })
  dialog.value = true
}

const save = async () => {
  saving.value = true
  error.value = ''
  try {
    await studySmartAdminApi.saveEmailTemplate(form.key, { subject: form.subject, body: form.body, is_active: form.is_active })
    notice.value = `Saved "${form.name}". Students receive the new wording from now on.`
    dialog.value = false
    await load()
  } catch (e) {
    error.value = errorMessage(e)
  } finally {
    saving.value = false
  }
}

const reset = async (row: EmailTemplateRow) => {
  if (!(await confirm({ title: `Restore the built-in wording for "${row.name}"?`, confirmText: 'Restore' }))) return
  notice.value = (await studySmartAdminApi.resetEmailTemplate(row.key)).message
  await load()
}

onMounted(load)
</script>

<template>
  <div>
    <h1 class="text-h5 mb-1">Email templates</h1>
    <p class="text-body-2 text-medium-emphasis mb-4">
      Use <code v-pre>{{variable}}</code> placeholders. Values are HTML-escaped when sent.
    </p>
    <v-alert v-if="error" type="error" variant="tonal" class="mb-4" closable @click:close="error = ''">{{ error }}</v-alert>
    <v-alert v-if="notice" type="success" variant="tonal" class="mb-4" closable @click:close="notice = ''">{{ notice }}</v-alert>

    <v-card rounded="lg" variant="outlined">
      <v-list lines="two">
        <v-list-item v-for="row in rows" :key="row.key" :title="row.name" :subtitle="`${row.subject} · variables: ${row.variables.join(', ')}`">
          <template #append>
            <div class="d-flex align-center ga-2">
              <v-chip size="small" variant="tonal" :color="row.customised ? 'primary' : 'default'">{{ row.customised ? 'Customised' : 'Default' }}</v-chip>
              <v-btn size="small" variant="text" @click="edit(row)">Edit</v-btn>
              <v-btn v-if="row.customised" size="small" variant="text" color="warning" @click="reset(row)">Reset</v-btn>
            </div>
          </template>
        </v-list-item>
      </v-list>
    </v-card>

    <v-dialog v-model="dialog" max-width="960" scrollable>
      <v-card rounded="lg">
        <v-card-title class="pa-4">{{ form.name }}</v-card-title>
        <v-card-text>
          <v-text-field v-model="form.subject" label="Subject" />
          <v-textarea v-model="form.body" label="HTML body" rows="10" auto-grow class="font-mono" />
          <div class="text-caption">
            Available:
            <code v-for="v in form.variables" :key="v" class="mx-1">{{ placeholder(v) }}</code>
          </div>
          <v-switch v-model="form.is_active" label="Send this email" color="primary" hide-details />

          <div class="d-flex align-center mt-6 mb-2">
            <div class="text-subtitle-2 font-weight-bold">Preview as the student receives it</div>
            <v-spacer />
            <v-btn variant="tonal" color="primary" size="small" class="text-none" prepend-icon="ri-eye-line" :loading="previewing" @click="showPreview">Show preview</v-btn>
          </div>
          <div v-if="preview" class="preview-frame rounded-xl overflow-hidden">
            <iframe :srcdoc="preview.html" title="Email preview" class="w-100" style="border:0;height:620px;background:#eef2ff" />
          </div>
        </v-card-text>
        <v-card-actions class="pa-4">
          <v-spacer />
          <v-btn variant="text" @click="dialog = false">Cancel</v-btn>
          <v-btn color="primary" :loading="saving" :disabled="!form.subject || !form.body" @click="save">Save template</v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>
  </div>
</template>
