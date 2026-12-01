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

const challenge = ref<string | null>(null)
const code = ref('')
const useRecovery = ref(false)

const finish = (token: string, user: Parameters<typeof studySmartSession.save>[1]) => {
  if (!user.can_manage_content) {
    error.value = 'This account does not have content-management access.'

    return
  }
  studySmartSession.save(token, user)
  router.push({ name: 'studysmart-overview' })
}

const submit = async () => {
  error.value = ''
  loading.value = true
  try {
    const res = await studySmartAdminApi.login(email.value, password.value)
    if (res.two_factor) {
      challenge.value = res.challenge
      password.value = ''

      return
    }
    finish(res.token, res.user)
  } catch (e) {
    error.value = errorMessage(e)
    password.value = ''
  } finally {
    loading.value = false
  }
}

const submitCode = async () => {
  if (!challenge.value) return
  error.value = ''
  loading.value = true
  try {
    const payload = useRecovery.value ? { recovery_code: code.value.trim() } : { code: code.value.replace(/\s/g, '') }
    const res = await studySmartAdminApi.twoFactorLogin(challenge.value, payload)
    finish(res.token, res.user)
  } catch (e) {
    error.value = errorMessage(e)
    code.value = ''
  } finally {
    loading.value = false
  }
}

const startOver = () => {
  challenge.value = null
  code.value = ''
  useRecovery.value = false
  error.value = ''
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

    <v-form v-if="!challenge" :disabled="loading" @submit.prevent="submit">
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

    <v-form v-else :disabled="loading" @submit.prevent="submitCode">
      <p class="text-body-2 text-medium-emphasis mb-4">
        {{ useRecovery ? 'Enter one of your recovery codes. Each code works once.' : 'Enter the 6-digit code from your authenticator app.' }}
      </p>
      <v-text-field
        v-model="code"
        :label="useRecovery ? 'Recovery code' : 'Authentication code'"
        :inputmode="useRecovery ? 'text' : 'numeric'"
        autocomplete="one-time-code"
        autofocus
        maxlength="20"
        variant="outlined"
        prepend-inner-icon="ri-shield-keyhole-line"
        hide-details="auto"
        class="mb-6"
      />
      <v-btn block color="primary" size="large" type="submit" :loading="loading" :disabled="loading || !code" append-icon="ri-arrow-right-line">Verify and sign in</v-btn>
      <div class="d-flex justify-space-between mt-4">
        <v-btn variant="text" size="small" @click="useRecovery = !useRecovery">{{ useRecovery ? 'Use an authenticator code' : 'Use a recovery code' }}</v-btn>
        <v-btn variant="text" size="small" @click="startOver">Start again</v-btn>
      </div>
    </v-form>
  </AuthShell>
</template>
