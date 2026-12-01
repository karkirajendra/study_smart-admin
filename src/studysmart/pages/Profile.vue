<script setup lang="ts">
import { computed, onMounted, reactive, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { studySmartAdminApi } from '../api/studySmartAdminApi'
import { errorMessage, studySmartSession, type StudySmartUser } from '../api/client'
import type { ActivityRow, DeviceRow, MfaSetup, ProfileUser } from '../api/types'
import { useFeedback } from '../composables/useFeedback'

/** The signed-in user's own profile: details, password, two-factor sign-in, devices and recent activity. */
const route = useRoute()
const router = useRouter()
const { notify, confirm } = useFeedback()

const tabs = [
  { value: 'profile', label: 'Profile', icon: 'ri-user-line' },
  { value: 'security', label: 'Password and two-factor', icon: 'ri-shield-keyhole-line' },
  { value: 'devices', label: 'Devices', icon: 'ri-computer-line' },
  { value: 'activity', label: 'Activity', icon: 'ri-history-line' },
]
const tab = ref(String(route.query.tab ?? 'profile'))
watch(tab, v => router.replace({ query: { ...route.query, tab: v } }))

const user = ref<ProfileUser | null>(null)
const mfaEnabled = ref(false)
const devices = ref<DeviceRow[]>([])
const activity = ref<ActivityRow[]>([])
const loading = ref(true)
const error = ref('')

// Details
const details = reactive({ name: '', email: '' })
const savingDetails = ref(false)
const detailsError = ref('')

// Password
const pw = reactive({ current: '', next: '', confirm: '' })
const showPw = ref(false)
const savingPw = ref(false)
const pwError = ref('')
const pwRules = computed(() => [
  { label: 'At least 10 characters', ok: pw.next.length >= 10 },
  { label: 'Contains a letter', ok: /[A-Za-z]/.test(pw.next) },
  { label: 'Contains a number', ok: /\d/.test(pw.next) },
  { label: 'Passwords match', ok: pw.next !== '' && pw.next === pw.confirm },
])
const pwValid = computed(() => pwRules.value.every(r => r.ok) && pw.current !== '')

// Two-factor
const setup = ref<MfaSetup | null>(null)
const setupCode = ref('')
const recoveryCodes = ref<string[]>([])
const mfaPassword = ref('')
const mfaBusy = ref(false)
const mfaError = ref('')

const load = async () => {
  loading.value = true
  error.value = ''
  try {
    const res = await studySmartAdminApi.profile()
    user.value = res.user
    mfaEnabled.value = res.mfa.enabled
    devices.value = res.devices
    activity.value = res.activity
    details.name = res.user.name
    details.email = res.user.email
  } catch (e) {
    error.value = errorMessage(e)
  } finally {
    loading.value = false
  }
}

const saveDetails = async () => {
  savingDetails.value = true
  detailsError.value = ''
  try {
    const res = await studySmartAdminApi.updateProfile({ name: details.name, email: details.email })
    user.value = res.user
    const token = studySmartSession.getToken()
    const current = studySmartSession.getUser()
    if (token && current) studySmartSession.save(token, { ...current, name: res.user.name, email: res.user.email } satisfies StudySmartUser)
    notify('Profile saved.')
    if (res.user.email !== details.email) notify('Your email changed. Verify the new address.', 'info')
  } catch (e) {
    detailsError.value = errorMessage(e)
  } finally {
    savingDetails.value = false
  }
}

const changePassword = async () => {
  savingPw.value = true
  pwError.value = ''
  try {
    const res = await studySmartAdminApi.changePassword({ current_password: pw.current, password: pw.next, password_confirmation: pw.confirm })
    notify(res.message)
    Object.assign(pw, { current: '', next: '', confirm: '' })
    await load()
  } catch (e) {
    pwError.value = errorMessage(e)
  } finally {
    savingPw.value = false
  }
}

const beginMfa = async () => {
  mfaBusy.value = true
  mfaError.value = ''
  try {
    setup.value = (await studySmartAdminApi.mfaBegin()).setup
  } catch (e) {
    mfaError.value = errorMessage(e)
  } finally {
    mfaBusy.value = false
  }
}

const confirmMfa = async () => {
  mfaBusy.value = true
  mfaError.value = ''
  try {
    const res = await studySmartAdminApi.mfaConfirm(setupCode.value.replace(/\s/g, ''))
    recoveryCodes.value = res.recovery_codes
    mfaEnabled.value = res.mfa.enabled
    setup.value = null
    setupCode.value = ''
    notify('Two-factor sign-in is on.')
    await load()
  } catch (e) {
    mfaError.value = errorMessage(e)
  } finally {
    mfaBusy.value = false
  }
}

const newRecoveryCodes = async () => {
  if (!mfaPassword.value) return
  mfaBusy.value = true
  mfaError.value = ''
  try {
    recoveryCodes.value = (await studySmartAdminApi.mfaRecoveryCodes(mfaPassword.value)).recovery_codes
    mfaPassword.value = ''
    notify('New recovery codes created. The old ones no longer work.')
  } catch (e) {
    mfaError.value = errorMessage(e)
  } finally {
    mfaBusy.value = false
  }
}

const disableMfa = async () => {
  const ok = await confirm({ title: 'Turn off two-factor sign-in?', text: 'Your account will be protected by your password alone.', confirmText: 'Turn off' })
  if (!ok) return
  mfaBusy.value = true
  mfaError.value = ''
  try {
    await studySmartAdminApi.mfaDisable(mfaPassword.value)
    mfaEnabled.value = false
    mfaPassword.value = ''
    recoveryCodes.value = []
    notify('Two-factor sign-in is off.')
  } catch (e) {
    mfaError.value = errorMessage(e)
  } finally {
    mfaBusy.value = false
  }
}

const copyCodes = async () => {
  try {
    await navigator.clipboard.writeText(recoveryCodes.value.join('\n'))
    notify('Recovery codes copied.')
  } catch {
    notify('Could not copy. Write the codes down instead.', 'warning')
  }
}

const revoke = async (d: DeviceRow) => {
  const ok = await confirm({
    title: d.current ? 'Sign out of this device?' : 'Sign out this device?',
    text: d.current ? 'You will be taken to the sign-in page.' : `“${d.name}” will need to sign in again.`,
    confirmText: 'Sign out',
  })
  if (!ok) return
  try {
    await studySmartAdminApi.revokeDevice(d.id)
    if (d.current) {
      studySmartSession.clear()
      router.push({ name: 'studysmart-login' })

      return
    }
    notify('That device has been signed out.')
    await load()
  } catch (e) {
    notify(errorMessage(e), 'error')
  }
}

const when = (value: string | null) => (value ? new Date(value).toLocaleString() : '—')

onMounted(load)
</script>

<template>
  <div>
    <h1 class="text-h5 mb-1">Profile and security</h1>
    <p class="text-body-2 text-medium-emphasis mb-4">Your account details, password, two-factor sign-in, and where you are signed in.</p>

    <v-alert v-if="error" type="error" variant="tonal" class="mb-4" closable @click:close="error = ''">{{ error }}</v-alert>

    <v-tabs v-model="tab" color="primary" class="mb-4" show-arrows>
      <v-tab v-for="t in tabs" :key="t.value" :value="t.value" :prepend-icon="t.icon">{{ t.label }}</v-tab>
    </v-tabs>

    <v-window v-model="tab">
      <!-- Profile -->
      <v-window-item value="profile">
        <v-card rounded="lg" variant="outlined" class="pa-4" style="max-width: 640px">
          <v-alert v-if="user && !user.email_verified" type="warning" variant="tonal" class="mb-4">Your email address is not verified yet.</v-alert>
          <v-alert v-if="detailsError" type="error" variant="tonal" class="mb-4">{{ detailsError }}</v-alert>
          <v-form @submit.prevent="saveDetails">
            <v-text-field v-model="details.name" label="Full name" autocomplete="name" :disabled="loading" class="mb-2" />
            <v-text-field v-model="details.email" label="Email" type="email" autocomplete="email" :disabled="loading" hint="Changing your email means verifying the new address." persistent-hint class="mb-4" />
            <div class="d-flex ga-3 align-center">
              <v-chip size="small" variant="tonal" prepend-icon="ri-shield-user-line">{{ user?.role ?? '—' }}</v-chip>
              <v-spacer />
              <v-btn type="submit" color="primary" :loading="savingDetails" :disabled="!details.name || !details.email || loading">Save changes</v-btn>
            </div>
          </v-form>
        </v-card>
      </v-window-item>

      <!-- Password and two-factor -->
      <v-window-item value="security">
        <v-row>
          <v-col cols="12" lg="6">
            <v-card rounded="lg" variant="outlined" class="pa-4 h-100">
              <div class="text-subtitle-1 font-weight-medium mb-1">Change password</div>
              <p class="text-body-2 text-medium-emphasis mb-4">Changing your password signs out every other device.</p>
              <v-alert v-if="pwError" type="error" variant="tonal" class="mb-4" role="alert">{{ pwError }}</v-alert>
              <v-form @submit.prevent="changePassword">
                <v-text-field v-model="pw.current" label="Current password" type="password" autocomplete="current-password" class="mb-2" />
                <v-text-field v-model="pw.next" label="New password" :type="showPw ? 'text' : 'password'" autocomplete="new-password" :append-inner-icon="showPw ? 'ri-eye-off-line' : 'ri-eye-line'" @click:append-inner="showPw = !showPw" class="mb-2" />
                <v-text-field v-model="pw.confirm" label="Confirm new password" :type="showPw ? 'text' : 'password'" autocomplete="new-password" class="mb-2" />
                <ul class="text-body-2 mb-4 pl-0" style="list-style: none">
                  <li v-for="r in pwRules" :key="r.label" :class="r.ok ? 'text-success' : 'text-medium-emphasis'">
                    <v-icon :icon="r.ok ? 'ri-checkbox-circle-line' : 'ri-checkbox-blank-circle-line'" size="16" class="mr-1" />{{ r.label }}
                  </li>
                </ul>
                <v-btn type="submit" color="primary" :loading="savingPw" :disabled="!pwValid || savingPw">Change password</v-btn>
              </v-form>
            </v-card>
          </v-col>

          <v-col cols="12" lg="6">
            <v-card rounded="lg" variant="outlined" class="pa-4 h-100">
              <div class="d-flex align-center mb-1">
                <div class="text-subtitle-1 font-weight-medium">Two-factor sign-in</div>
                <v-spacer />
                <v-chip size="small" :color="mfaEnabled ? 'success' : 'default'" variant="tonal">{{ mfaEnabled ? 'On' : 'Off' }}</v-chip>
              </div>
              <p class="text-body-2 text-medium-emphasis mb-4">Asks for a code from your authenticator app each time you sign in.</p>
              <v-alert v-if="mfaError" type="error" variant="tonal" class="mb-4" role="alert">{{ mfaError }}</v-alert>

              <!-- Recovery codes, shown once -->
              <v-alert v-if="recoveryCodes.length" type="warning" variant="tonal" class="mb-4" title="Save these recovery codes now">
                <p class="mb-2">Each code works once, when you cannot use your authenticator app. They will not be shown again.</p>
                <code class="d-block mb-2" style="white-space: pre-wrap; font-size: 0.95rem">{{ recoveryCodes.join('\n') }}</code>
                <v-btn size="small" variant="outlined" prepend-icon="ri-file-copy-line" @click="copyCodes">Copy codes</v-btn>
              </v-alert>

              <!-- Off: set up -->
              <template v-if="!mfaEnabled">
                <div v-if="!setup">
                  <v-btn color="primary" :loading="mfaBusy" prepend-icon="ri-qr-code-line" @click="beginMfa">Set up two-factor sign-in</v-btn>
                </div>
                <div v-else>
                  <p class="text-body-2 mb-3">Scan this code with your authenticator app, then enter the 6-digit code it shows.</p>
                  <div class="mfa-qr mb-2" v-html="setup.qr_svg" />
                  <div class="text-body-2 mb-4">
                    Can't scan? Enter this key: <code class="text-break">{{ setup.secret }}</code>
                  </div>
                  <v-text-field v-model="setupCode" label="6-digit code" inputmode="numeric" autocomplete="one-time-code" maxlength="10" class="mb-2" />
                  <v-btn color="primary" :loading="mfaBusy" :disabled="setupCode.length < 6" @click="confirmMfa">Turn on</v-btn>
                </div>
              </template>

              <!-- On: manage -->
              <template v-else>
                <div class="text-body-2 mb-3">Enter your password to create new recovery codes, or to turn two-factor sign-in off.</div>
                <v-text-field v-model="mfaPassword" label="Your password" type="password" autocomplete="current-password" class="mb-2" />
                <div class="d-flex flex-wrap ga-2">
                  <v-btn variant="outlined" :loading="mfaBusy" :disabled="!mfaPassword" @click="newRecoveryCodes">New recovery codes</v-btn>
                  <v-btn color="error" variant="text" :loading="mfaBusy" :disabled="!mfaPassword" @click="disableMfa">Turn off</v-btn>
                </div>
              </template>
            </v-card>
          </v-col>
        </v-row>
      </v-window-item>

      <!-- Devices -->
      <v-window-item value="devices">
        <v-card rounded="lg" variant="outlined">
          <v-table density="comfortable">
            <thead><tr><th>Device</th><th>Signed in</th><th>Last used</th><th class="text-right" /></tr></thead>
            <tbody>
              <tr v-for="d in devices" :key="d.id">
                <td>
                  {{ d.name }}
                  <v-chip v-if="d.current" size="x-small" color="primary" variant="tonal" class="ml-1">This device</v-chip>
                </td>
                <td>{{ when(d.created_at) }}</td>
                <td>{{ when(d.last_used_at) }}</td>
                <td class="text-right">
                  <v-btn variant="text" size="small" color="error" @click="revoke(d)">Sign out</v-btn>
                </td>
              </tr>
              <tr v-if="!loading && devices.length === 0"><td colspan="4" class="text-medium-emphasis pa-6 text-center">No devices.</td></tr>
            </tbody>
          </v-table>
        </v-card>
      </v-window-item>

      <!-- Activity -->
      <v-window-item value="activity">
        <v-card rounded="lg" variant="outlined">
          <v-table density="comfortable">
            <thead><tr><th>When</th><th>Action</th><th>Record</th><th>IP address</th></tr></thead>
            <tbody>
              <tr v-for="a in activity" :key="a.id">
                <td class="text-no-wrap">{{ when(a.created_at) }}</td>
                <td>{{ a.action }}</td>
                <td>{{ a.subject_type ?? '—' }}</td>
                <td>{{ a.ip ?? '—' }}</td>
              </tr>
              <tr v-if="!loading && activity.length === 0"><td colspan="4" class="text-medium-emphasis pa-6 text-center">No recorded activity yet.</td></tr>
            </tbody>
          </v-table>
        </v-card>
      </v-window-item>
    </v-window>
  </div>
</template>

<style scoped>
.mfa-qr :deep(svg) {
  width: 200px;
  height: 200px;
  background: #fff;
  padding: 8px;
  border-radius: 8px;
}
</style>
