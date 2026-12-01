<script setup lang="ts">
import { onMounted, reactive, ref, watch } from 'vue'
import { studySmartAdminApi } from '../api/studySmartAdminApi'
import { errorMessage } from '../api/client'
import type { RoleRow, StaffUserRow } from '../api/types'

const users = ref<StaffUserRow[]>([])
const roles = ref<RoleRow[]>([])
const roleFilter = ref<string | null>(null)
const search = ref('')
const page = ref(1)
const lastPage = ref(1)
const error = ref('')
const notice = ref('')
const busy = ref(false)

const inviteDialog = ref(false)
const invite = reactive({ name: '', email: '', role: 'content_manager' })
const roleDialog = ref(false)
const roleTarget = ref<StaffUserRow | null>(null)
const newRole = ref('')

const headers = [
  { title: 'Name', key: 'name' },
  { title: 'Email', key: 'email' },
  { title: 'Role', key: 'role' },
  { title: '2FA', key: 'two_factor' },
  { title: 'Last sign-in', key: 'last_login_at' },
  { title: '', key: 'actions', sortable: false, align: 'end' as const },
]
const roleOptions = [
  { title: 'Content manager', value: 'content_manager' },
  { title: 'Administrator', value: 'admin' },
]

const load = async () => {
  try {
    const res = await studySmartAdminApi.staffUsers({ role: roleFilter.value ?? undefined, q: search.value || undefined, page: page.value })
    users.value = res.data
    lastPage.value = res.last_page
  } catch (e) {
    error.value = errorMessage(e)
  }
}

const run = async (action: () => Promise<unknown>, message: string) => {
  busy.value = true
  error.value = ''
  notice.value = ''
  try {
    await action()
    notice.value = message
    await load()
    return true
  } catch (e) {
    error.value = errorMessage(e)
    return false
  } finally {
    busy.value = false
  }
}

const sendInvite = async () => {
  if (await run(() => studySmartAdminApi.inviteStaff({ ...invite }), `Invitation sent to ${invite.email}. They set their own password from the link.`)) {
    inviteDialog.value = false
    Object.assign(invite, { name: '', email: '', role: 'content_manager' })
  }
}

const openRole = (u: StaffUserRow) => { roleTarget.value = u; newRole.value = u.role; roleDialog.value = true }
const saveRole = async () => {
  if (!roleTarget.value) return
  if (await run(() => studySmartAdminApi.changeRole(roleTarget.value!.id, newRole.value), 'Role updated. The change is in the audit log.')) roleDialog.value = false
}

const unlock = async (u: StaffUserRow) => {
  busy.value = true
  error.value = ''
  try {
    const res = await studySmartAdminApi.unlockUser(u.id)
    notice.value = res.data.was_locked ? `${u.name} is unlocked.` : `${u.name} was not locked.`
  } catch (e) {
    error.value = errorMessage(e)
  } finally {
    busy.value = false
  }
}

onMounted(async () => { roles.value = (await studySmartAdminApi.roles()).data; await load() })
watch([roleFilter, page], load)
watch(search, () => { page.value = 1; load() })
</script>

<template>
  <div>
    <div class="d-flex flex-wrap align-center mb-4 ga-2">
      <h1 class="text-h5">Staff and roles</h1>
      <v-spacer />
      <v-btn color="primary" prepend-icon="ri-user-add-line" @click="inviteDialog = true">Invite staff</v-btn>
    </div>
    <v-alert v-if="error" type="error" variant="tonal" class="mb-4" closable @click:close="error = ''">{{ error }}</v-alert>
    <v-alert v-if="notice" type="success" variant="tonal" class="mb-4" closable @click:close="notice = ''">{{ notice }}</v-alert>

    <v-row>
      <v-col cols="12" lg="8">
        <v-card rounded="lg" variant="outlined">
          <v-card-item>
            <div class="d-flex flex-wrap ga-2">
              <v-text-field v-model="search" placeholder="Search name or email" density="compact" hide-details prepend-inner-icon="ri-search-line" style="min-width: 220px" />
              <v-select v-model="roleFilter" :items="[{ title: 'All roles', value: null }, ...roles.map(r => ({ title: r.name, value: r.key }))]" density="compact" hide-details style="min-width: 180px" />
            </div>
          </v-card-item>
          <v-table density="comfortable">
            <thead><tr><th v-for="h in headers" :key="h.key" :class="h.align === 'end' ? 'text-right' : ''">{{ h.title }}</th></tr></thead>
            <tbody>
              <tr v-for="u in users" :key="u.id">
                <td>{{ u.name }}</td>
                <td>{{ u.email }}</td>
                <td><v-chip size="small" variant="tonal">{{ roles.find(r => r.key === u.role)?.name ?? u.role }}</v-chip></td>
                <td>{{ u.two_factor_confirmed_at ? 'On' : 'Off' }}</td>
                <td class="text-no-wrap">{{ u.last_login_at ? new Date(u.last_login_at).toLocaleDateString() : 'Never' }}</td>
                <td class="text-right text-no-wrap">
                  <v-btn size="small" variant="text" :disabled="busy" @click="openRole(u)">Change role</v-btn>
                  <v-btn size="small" variant="text" :disabled="busy" @click="unlock(u)">Unlock</v-btn>
                </td>
              </tr>
              <tr v-if="users.length === 0"><td colspan="6" class="text-medium-emphasis">No accounts match.</td></tr>
            </tbody>
          </v-table>
          <div v-if="lastPage > 1" class="d-flex justify-end pa-3"><v-pagination v-model="page" :length="lastPage" :total-visible="5" /></div>
        </v-card>
      </v-col>

      <v-col cols="12" lg="4">
        <v-card rounded="lg" variant="outlined">
          <v-card-item><v-card-title>What each role can do</v-card-title></v-card-item>
          <v-card-text>
            <div v-for="r in roles" :key="r.key" class="mb-4">
              <div class="font-weight-medium">{{ r.name }}</div>
              <ul class="text-body-2 text-medium-emphasis ml-4">
                <li v-for="p in r.permissions" :key="p.key">{{ p.description }}</li>
              </ul>
            </div>
          </v-card-text>
        </v-card>
      </v-col>
    </v-row>

    <v-dialog v-model="inviteDialog" max-width="520">
      <v-card rounded="lg">
        <v-card-title class="pa-4">Invite a staff member</v-card-title>
        <v-card-text>
          <p class="text-body-2 text-medium-emphasis mb-3">They receive an email with a one-time link to choose their own password. No password is ever shared with you.</p>
          <v-text-field v-model="invite.name" label="Full name" />
          <v-text-field v-model="invite.email" label="Email" type="email" />
          <v-select v-model="invite.role" :items="roleOptions" label="Role" />
        </v-card-text>
        <v-card-actions class="pa-4"><v-spacer /><v-btn variant="text" @click="inviteDialog = false">Cancel</v-btn><v-btn color="primary" :loading="busy" :disabled="!invite.name || !invite.email" @click="sendInvite">Send invitation</v-btn></v-card-actions>
      </v-card>
    </v-dialog>

    <v-dialog v-model="roleDialog" max-width="420">
      <v-card rounded="lg">
        <v-card-title class="pa-4">Change role for {{ roleTarget?.name }}</v-card-title>
        <v-card-text>
          <v-select v-model="newRole" :items="roles.map(r => ({ title: r.name, value: r.key }))" label="New role" />
          <p class="text-body-2 text-medium-emphasis">Role changes take effect on the next request and are recorded in the audit log.</p>
        </v-card-text>
        <v-card-actions class="pa-4"><v-spacer /><v-btn variant="text" @click="roleDialog = false">Cancel</v-btn><v-btn color="primary" :loading="busy" @click="saveRole">Save role</v-btn></v-card-actions>
      </v-card>
    </v-dialog>
  </div>
</template>
