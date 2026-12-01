<script setup lang="ts">
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import AuthShell from '../layout/AuthShell.vue'
import { studySmartAdminApi } from '../api/studySmartAdminApi'
import { errorMessage, studySmartSession } from '../api/client'

const router = useRouter()
const email = ref('')
const password = ref('')
const showPassword = ref(false)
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
    password.value = ''
  }
}
</script>

<template>
  <AuthShell>
    <div class="sa-admin-eyebrow">Administrator access</div>
    <div class="sa-admin-heading">
      <h2>Welcome back</h2>
      <p>Enter your administrator credentials to continue.</p>
    </div>

    <v-alert v-if="error" type="error" variant="tonal" density="comfortable" class="mb-4" role="alert" icon="ri-error-warning-line">{{ error }}</v-alert>

    <v-form :disabled="loading" @submit.prevent="submit">
      <v-text-field
        v-model.trim="email"
        label="Email address"
        type="email"
        name="email"
        autocomplete="username"
        inputmode="email"
        autofocus
        variant="outlined"
        prepend-inner-icon="ri-mail-line"
        hide-details="auto"
        class="mb-4"
      />
      <v-text-field
        v-model="password"
        label="Password"
        name="password"
        autocomplete="current-password"
        :type="showPassword ? 'text' : 'password'"
        variant="outlined"
        prepend-inner-icon="ri-lock-password-line"
        :append-inner-icon="showPassword ? 'ri-eye-off-line' : 'ri-eye-line'"
        hide-details="auto"
        class="mb-6"
        @click:append-inner="showPassword = !showPassword"
      />
      <v-btn block color="primary" size="large" type="submit" :loading="loading" :disabled="loading" append-icon="ri-arrow-right-line">
        Sign in
      </v-btn>
    </v-form>
  </AuthShell>
</template>
