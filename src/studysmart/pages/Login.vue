<script setup lang="ts">
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { studySmartAdminApi } from '../api/studySmartAdminApi'
import { errorMessage, studySmartSession } from '../api/client'

const router = useRouter()
const email = ref('')
const password = ref('')
const loading = ref(false)
const error = ref('')

const submit = async () => {
  error.value = ''
  loading.value = true
  try {
    const res = await studySmartAdminApi.login(email.value, password.value)
    if (!res.user.can_manage_content) {
      error.value = 'This account does not have content-management access.'

      return
    }
    studySmartSession.save(res.token, res.user)
    router.push({ name: 'studysmart-overview' })
  } catch (e) {
    error.value = errorMessage(e)
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <v-container class="fill-height" fluid>
    <v-row justify="center" align="center">
      <v-col cols="12" sm="8" md="4">
        <v-card class="pa-6" rounded="lg" elevation="2">
          <v-card-title class="text-h5 px-0">StudySmart admin</v-card-title>
          <v-card-subtitle class="px-0 mb-4">Content managers and administrators sign in here.</v-card-subtitle>
          <v-alert v-if="error" type="error" variant="tonal" class="mb-4">{{ error }}</v-alert>
          <v-form @submit.prevent="submit">
            <v-text-field v-model="email" label="Email" type="email" autocomplete="username" required />
            <v-text-field v-model="password" label="Password" type="password" autocomplete="current-password" required />
            <v-btn type="submit" block color="primary" size="large" :loading="loading">Sign in</v-btn>
          </v-form>
        </v-card>
      </v-col>
    </v-row>
  </v-container>
</template>
