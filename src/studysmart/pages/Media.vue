<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { studySmartAdminApi } from '../api/studySmartAdminApi'
import { errorMessage } from '../api/client'
import type { CmsRecordRow } from '../api/types'
import { useFeedback } from '../composables/useFeedback'

/** Media library: upload images and files once, then copy their links into any content. */
const { notify, confirm } = useFeedback()
const items = ref<CmsRecordRow[]>([])
const loading = ref(false)
const uploading = ref(false)
const error = ref('')
const search = ref('')

const isImage = (url: string | null) => !!url && /\.(png|jpe?g|gif|webp)(\?.*)?$/i.test(url)
const visible = computed(() => items.value.filter(i => !search.value || i.title.toLowerCase().includes(search.value.toLowerCase())))

const load = async () => {
  loading.value = true
  try {
    items.value = (await studySmartAdminApi.contentRecords('media')).data
  } catch (e) {
    error.value = errorMessage(e)
  } finally {
    loading.value = false
  }
}

const onPick = async (picked: File | File[] | null) => {
  const file = Array.isArray(picked) ? picked[0] : picked
  if (!file) return
  uploading.value = true
  error.value = ''
  try {
    const res = await studySmartAdminApi.uploadFile(file, isImage(file.name) ? 'image' : 'file')
    await studySmartAdminApi.createContentRecord('media', {
      title: file.name.replace(/\.[^.]+$/, '').slice(0, 250) || 'Untitled',
      file_url: res.url,
      data: { alt: '' },
    })
    notify('Uploaded to the media library.')
    await load()
  } catch (e) {
    error.value = errorMessage(e)
  } finally {
    uploading.value = false
  }
}

const copy = async (url: string | null) => {
  if (!url) return
  try {
    await navigator.clipboard.writeText(url)
    notify('Link copied.')
  } catch {
    notify('Could not copy. Select the link and copy it manually.', 'warning')
  }
}

const remove = async (item: CmsRecordRow) => {
  const ok = await confirm({ title: `Delete “${item.title}”?`, text: 'Pages that already use this link will show a broken image.', confirmText: 'Delete' })
  if (!ok) return
  try {
    await studySmartAdminApi.deleteContentRecord(item.id)
    notify('Deleted.')
    await load()
  } catch (e) {
    notify(errorMessage(e), 'error')
  }
}

onMounted(load)
</script>

<template>
  <div>
    <div class="d-flex align-center flex-wrap ga-3 mb-4">
      <div>
        <h1 class="text-h5">Media library</h1>
        <div class="text-body-2 text-medium-emphasis">{{ items.length }} files. Copy a link to use it in blog posts, sliders and other content.</div>
      </div>
      <v-spacer />
      <v-text-field v-model="search" placeholder="Search" density="compact" variant="outlined" hide-details prepend-inner-icon="ri-search-line" style="max-width: 240px" clearable />
    </div>

    <v-card rounded="lg" variant="outlined" class="pa-4 mb-6">
      <v-file-input
        label="Upload an image or document"
        accept="image/*,.pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.txt,.zip"
        variant="outlined"
        density="comfortable"
        hide-details="auto"
        prepend-icon=""
        prepend-inner-icon="ri-upload-cloud-2-line"
        :loading="uploading"
        :disabled="uploading"
        @update:model-value="onPick"
      />
      <div class="text-caption text-medium-emphasis mt-2">Up to 10 MB. Images: JPG, PNG, WebP, GIF. Documents: PDF, Word, Excel, PowerPoint, text, ZIP.</div>
    </v-card>

    <v-alert v-if="error" type="error" variant="tonal" class="mb-4" closable @click:close="error = ''">{{ error }}</v-alert>

    <v-row v-if="visible.length">
      <v-col v-for="item in visible" :key="item.id" cols="12" sm="6" md="4" lg="3">
        <v-card rounded="lg" variant="outlined" height="100%" class="d-flex flex-column">
          <v-img v-if="isImage(item.file_url)" :src="item.file_url ?? ''" height="150" cover :alt="item.data?.alt ? String(item.data.alt) : item.title" />
          <div v-else class="d-flex align-center justify-center bg-surface-variant" style="height: 150px">
            <v-icon icon="ri-file-text-line" size="48" />
          </div>
          <v-card-item>
            <v-card-title class="text-body-1 text-wrap">{{ item.title }}</v-card-title>
            <v-card-subtitle class="text-truncate">{{ item.file_url }}</v-card-subtitle>
          </v-card-item>
          <v-spacer />
          <v-card-actions>
            <v-btn variant="text" prepend-icon="ri-file-copy-line" @click="copy(item.file_url)">Copy link</v-btn>
            <v-spacer />
            <v-btn icon="ri-delete-bin-line" variant="text" color="error" :aria-label="`Delete ${item.title}`" @click="remove(item)" />
          </v-card-actions>
        </v-card>
      </v-col>
    </v-row>
    <v-card v-else-if="!loading" rounded="lg" variant="outlined" class="pa-8 text-center text-medium-emphasis">
      No files yet. Upload one above.
    </v-card>
  </div>
</template>
