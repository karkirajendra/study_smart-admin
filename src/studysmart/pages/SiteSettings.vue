<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { studySmartAdminApi } from '../api/studySmartAdminApi'
import { errorMessage } from '../api/client'
import type { SiteSettingRow } from '../api/types'
import { useFeedback } from '../composables/useFeedback'

/** Site settings in sections: general, logo and colours, home page, contact, social, footer, emails, search. */
const { notify, confirm } = useFeedback()
const rows = ref<SiteSettingRow[]>([])
const values = ref<Record<string, string>>({})
const saved = ref<Record<string, string>>({})
const error = ref('')
const loading = ref(true)
const saving = ref(false)
const uploading = ref<string | null>(null)
const section = ref('general')

const sections: Record<string, { title: string; icon: string; hint: string }> = {
  general: { title: 'General', icon: 'ri-global-line', hint: 'The name people see, and whether the site is open.' },
  branding: { title: 'Branding', icon: 'ri-palette-line', hint: 'Logos, favicon and the colours used across the site and emails.' },
  landing: { title: 'Home page', icon: 'ri-home-smile-line', hint: 'Headline, features, steps and what appears on the landing page.' },
  contact: { title: 'Contact details', icon: 'ri-phone-line', hint: 'Shown in the footer and on the contact page.' },
  social: { title: 'Social links', icon: 'ri-share-line', hint: 'Leave a link empty to hide that icon.' },
  footer: { title: 'Footer', icon: 'ri-layout-bottom-line', hint: 'The text and links at the bottom of every public page.' },
  email: { title: 'Emails', icon: 'ri-mail-line', hint: 'Who emails come from, and the footer of every email.' },
  seo: { title: 'Search and sharing', icon: 'ri-search-eye-line', hint: 'What search engines and social media show for the site.' },
}

const groups = computed(() => {
  const map = new Map<string, SiteSettingRow[]>()
  rows.value.forEach(r => map.set(r.group, [...(map.get(r.group) ?? []), r]))

  return [...map.entries()].filter(([g]) => sections[g]).sort(([a], [b]) => Object.keys(sections).indexOf(a) - Object.keys(sections).indexOf(b))
})
const current = computed(() => groups.value.find(([g]) => g === section.value)?.[1] ?? [])
const dirty = computed(() => Object.keys(values.value).some(k => values.value[k] !== saved.value[k]))
const dirtyIn = (group: string) => rows.value.some(r => r.group === group && values.value[r.key] !== saved.value[r.key])

const isBool = (r: SiteSettingRow) => r.type === 'bool'
const onOff = (r: SiteSettingRow) => values.value[r.key] === '1'
const setBool = (r: SiteSettingRow, v: boolean | null) => { values.value[r.key] = v ? '1' : '0' }

const load = async () => {
  loading.value = true
  try {
    rows.value = (await studySmartAdminApi.siteSettings()).data
    values.value = Object.fromEntries(rows.value.map(r => [r.key, r.value ?? '']))
    saved.value = { ...values.value }
  } catch (e) {
    error.value = errorMessage(e)
  } finally {
    loading.value = false
  }
}

const save = async () => {
  saving.value = true
  error.value = ''
  try {
    const changed: Record<string, string> = {}
    for (const key of Object.keys(values.value)) {
      const value = values.value[key] ?? ''
      if (value !== (saved.value[key] ?? '')) changed[key] = value
    }
    rows.value = (await studySmartAdminApi.saveSiteSettings(changed)).data
    saved.value = { ...values.value }
    notify('Settings saved. The public site and emails use them straight away.')
  } catch (e) {
    error.value = errorMessage(e)
  } finally {
    saving.value = false
  }
}

const discard = async () => {
  const ok = await confirm({ title: 'Discard your changes?', text: 'Settings go back to the last saved values.', confirmText: 'Discard', color: 'warning' })
  if (ok) values.value = { ...saved.value }
}

/** Uploads an image and fills the setting with its address. */
const upload = async (r: SiteSettingRow, picked: File | File[] | null) => {
  const file = Array.isArray(picked) ? picked[0] : picked
  if (!file) return
  uploading.value = r.key
  error.value = ''
  try {
    const res = await studySmartAdminApi.uploadFile(file, 'image')
    values.value[r.key] = res.url
    notify('Image uploaded. Save to publish it.', 'info')
  } catch (e) {
    error.value = errorMessage(e)
  } finally {
    uploading.value = null
  }
}

const inputType = (r: SiteSettingRow) => (r.type === 'email' ? 'email' : r.type === 'url' ? 'url' : 'text')

const sectionNeedsAttention = (group: string) => rows.value.some(r => r.group === group && r.type === 'image' && !values.value[r.key] && group === 'branding')

onMounted(load)
</script>

<template>
  <div>
    <div class="page-head">
      <div class="page-head__text">
        <h1 class="text-h5 font-weight-bold mb-1">Site settings</h1>
        <p class="text-body-2 text-medium-emphasis mb-0">Everything the public site and the emails show about your organisation. Changes apply straight away.</p>
      </div>
      <div class="page-head__actions">
        <v-chip v-if="dirty" color="warning" variant="tonal" prepend-icon="ri-edit-line" size="small">Unsaved changes</v-chip>
        <v-btn variant="text" :disabled="!dirty || saving" class="text-none" @click="discard">Discard</v-btn>
        <v-btn color="primary" :loading="saving" :disabled="!dirty" prepend-icon="ri-save-3-line" class="text-none" @click="save">Save changes</v-btn>
      </div>
    </div>

    <v-alert v-if="error" type="error" variant="tonal" class="mb-4" closable @click:close="error = ''">{{ error }}</v-alert>
    <v-progress-linear v-if="loading" indeterminate color="primary" rounded class="mb-4" />

    <v-row>
      <v-col cols="12" md="4" lg="3">
        <v-card rounded="xl" variant="outlined" class="sticky-nav">
          <v-list nav density="comfortable" aria-label="Setting sections">
            <v-list-item
              v-for="[group] in groups"
              :key="group"
              :active="section === group"
              :prepend-icon="sections[group].icon"
              :title="sections[group].title"
              rounded="lg"
              @click="section = group"
            >
              <template #append>
                <span v-if="dirtyIn(group)" class="dirty-dot" title="Unsaved changes" />
                <v-icon v-else-if="sectionNeedsAttention(group)" icon="ri-error-warning-line" color="warning" size="18" />
              </template>
            </v-list-item>
          </v-list>
        </v-card>
      </v-col>

      <v-col cols="12" md="8" lg="9">
        <v-card rounded="xl" variant="outlined" class="pa-6">
          <div class="d-flex align-center ga-3 mb-1">
            <v-avatar color="primary" variant="tonal" size="40"><v-icon :icon="sections[section]?.icon ?? 'ri-settings-line'" /></v-avatar>
            <div>
              <div class="text-h6 font-weight-bold">{{ sections[section]?.title }}</div>
              <div class="text-body-2 text-medium-emphasis">{{ sections[section]?.hint }}</div>
            </div>
          </div>
          <v-divider class="my-5" />

          <v-row dense>
            <template v-for="r in current" :key="r.key">
              <!-- Switch -->
              <v-col v-if="isBool(r)" cols="12">
                <v-switch :model-value="onOff(r)" color="primary" hide-details inset :label="r.label" @update:model-value="(v: boolean | null) => setBool(r, v)" />
                <div v-if="r.help" class="text-caption text-medium-emphasis ml-14">{{ r.help }}</div>
              </v-col>

              <!-- Image -->
              <v-col v-else-if="r.type === 'image'" cols="12" md="6">
                <div class="text-body-2 font-weight-medium mb-2">{{ r.label }}</div>
                <div class="image-slot d-flex align-center justify-center mb-2 rounded-lg">
                  <img v-if="values[r.key]" :src="values[r.key]" :alt="r.label" class="image-preview" />
                  <span v-else class="text-caption text-medium-emphasis">Using the default</span>
                </div>
                <v-file-input
                  accept="image/*"
                  :label="values[r.key] ? 'Replace image' : 'Upload image'"
                  density="comfortable"
                  variant="outlined"
                  prepend-icon=""
                  prepend-inner-icon="ri-image-add-line"
                  hide-details="auto"
                  :loading="uploading === r.key"
                  :disabled="uploading === r.key"
                  @update:model-value="(f: File | File[] | null) => upload(r, f)"
                />
                <div class="d-flex align-center ga-2 mt-2">
                  <v-text-field v-model="values[r.key]" label="Or paste a link" density="comfortable" variant="outlined" hide-details="auto" />
                  <v-btn v-if="values[r.key]" icon="ri-close-line" variant="text" :aria-label="`Remove ${r.label}`" @click="values[r.key] = ''" />
                </div>
                <div v-if="r.help" class="text-caption text-medium-emphasis mt-1">{{ r.help }}</div>
              </v-col>

              <!-- Colour -->
              <v-col v-else-if="r.type === 'color'" cols="12" md="6">
                <v-text-field v-model="values[r.key]" :label="r.label" density="comfortable" variant="outlined" hint="Six-digit hex code, for example #2563eb" persistent-hint maxlength="7" :rules="[(v: string) => /^#[0-9a-fA-F]{6}$/.test(v) || 'Use a six-digit hex colour']">
                  <template #append-inner>
                    <label class="swatch" :style="{ background: values[r.key] }" :aria-label="`Pick a colour for ${r.label}`">
                      <input type="color" :value="values[r.key]" :aria-label="r.label" @input="(e: Event) => (values[r.key] = (e.target as HTMLInputElement).value)">
                    </label>
                  </template>
                </v-text-field>
              </v-col>

              <!-- Long text and lists -->
              <v-col v-else-if="r.type === 'textarea' || r.type === 'list'" cols="12">
                <v-textarea v-model="values[r.key]" :label="r.label" rows="3" auto-grow variant="outlined" density="comfortable" :hint="r.help ?? (r.type === 'list' ? 'One item per line.' : '')" persistent-hint />
              </v-col>

              <!-- Single line -->
              <v-col v-else cols="12" md="6">
                <v-text-field v-model="values[r.key]" :label="r.label" :type="inputType(r)" variant="outlined" density="comfortable" :hint="r.help ?? ''" :persistent-hint="!!r.help" />
              </v-col>
            </template>
          </v-row>
        </v-card>

        <div class="page-head__actions justify-end mt-6">
          <v-btn variant="text" :disabled="!dirty || saving" class="text-none" @click="discard">Discard</v-btn>
          <v-btn color="primary" :loading="saving" :disabled="!dirty" class="text-none" @click="save">Save changes</v-btn>
        </div>
      </v-col>
    </v-row>
  </div>
</template>

<style scoped>
.sticky-nav {
  position: sticky;
  top: 80px;
}
.dirty-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: rgb(var(--v-theme-warning));
  display: inline-block;
}
.image-slot {
  min-height: 120px;
  border: 1px dashed rgb(var(--v-theme-on-surface), 0.2);
  padding: 12px;
}
.image-preview {
  max-height: 96px;
  max-width: 100%;
  object-fit: contain;
}
.swatch {
  position: relative;
  width: 28px;
  height: 28px;
  border-radius: 8px;
  border: 1px solid rgb(var(--v-theme-on-surface), 0.2);
  cursor: pointer;
  display: inline-block;
  overflow: hidden;
}
.swatch input {
  position: absolute;
  inset: 0;
  opacity: 0;
  width: 100%;
  height: 100%;
  cursor: pointer;
}
</style>
