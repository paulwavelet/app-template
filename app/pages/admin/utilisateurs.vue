<script setup lang="ts">
// Admin page: invite people and manage their roles. Accounts are Supabase Auth accounts;
// the server checks 'users:manage' / 'access:manage-roles' on every call.
import { z } from 'zod'
import type { FormSubmitEvent, TableColumn } from '@nuxt/ui'
import { roleLabel, USERS_PAGE_SIZE, type UserAccountDto } from '~/composables/useUsers'

useSeoMeta({ title: 'Utilisateurs' })

const toast = useToast()
const { can } = useCurrentUser()
const { page, data, status, error, refresh, inviteUser, changeRoles } = useUsers()
const forbidden = computed(() => error.value?.statusCode === 403)
const roleItems = computed(() => (data.value?.assignableRoles ?? []).map(role => ({ label: roleLabel(role), value: role })))

// Invitation form
const inviteSchema = z.object({
  email: z.email('Adresse email invalide'),
  role: z.string().min(1, 'Choisissez un rôle'),
})
type InviteSchema = z.output<typeof inviteSchema>
const invite = reactive({ email: '', role: 'member' })
const inviting = ref(false)

async function onInvite(event: FormSubmitEvent<InviteSchema>) {
  inviting.value = true
  try {
    await inviteUser(event.data)
    toast.add({ title: 'Invitation envoyée', description: `${event.data.email} va recevoir un email pour choisir son mot de passe.`, color: 'success', icon: 'i-lucide-mail-check' })
    invite.email = ''
  }
  catch (e) {
    toast.add({ title: 'L\'invitation n\'a pas pu être envoyée', description: apiErrorMessage(e, 'Réessayez dans un instant.'), color: 'error' })
  }
  finally {
    inviting.value = false
  }
}

// Role editing
const editing = ref<UserAccountDto | null>(null)
const editedRoles = ref<string[]>([])
const savingRoles = ref(false)
const editOpen = computed({
  get: () => editing.value !== null,
  set: (open: boolean) => {
    if (!open) editing.value = null
  },
})

function startEditing(user: UserAccountDto) {
  editing.value = user
  editedRoles.value = [...user.roles]
}

async function saveRoles() {
  if (!editing.value) return
  savingRoles.value = true
  try {
    await changeRoles(editing.value.id, editedRoles.value)
    toast.add({ title: 'Rôles mis à jour', color: 'success', icon: 'i-lucide-check' })
    editing.value = null
  }
  catch (e) {
    toast.add({ title: 'Les rôles n\'ont pas pu être modifiés', description: apiErrorMessage(e, 'Réessayez dans un instant.'), color: 'error' })
  }
  finally {
    savingRoles.value = false
  }
}

const dateFormat = new Intl.DateTimeFormat('fr-FR', { dateStyle: 'short', timeStyle: 'short' })
function formatDate(value: string | null) {
  return value ? dateFormat.format(new Date(value)) : 'Jamais'
}

const columns: TableColumn<UserAccountDto>[] = [
  { accessorKey: 'email', header: 'Email' },
  { accessorKey: 'roles', header: 'Rôles' },
  { accessorKey: 'status', header: 'Statut' },
  { accessorKey: 'lastSignInAt', header: 'Dernière connexion' },
  { id: 'actions', header: 'Actions' },
]
</script>

<template>
  <div class="space-y-8">
    <h1 class="text-2xl font-bold">
      Utilisateurs
    </h1>

    <div
      v-if="status === 'pending'"
      class="space-y-3"
      role="status"
      aria-label="Chargement des utilisateurs"
    >
      <USkeleton
        v-for="i in 3"
        :key="i"
        class="h-12 w-full"
      />
    </div>

    <UAlert
      v-else-if="forbidden"
      color="neutral"
      variant="subtle"
      icon="i-lucide-lock"
      title="Accès réservé aux administrateurs"
      description="Demandez à un administrateur si vous avez besoin de cette page."
    />

    <UAlert
      v-else-if="error"
      color="error"
      icon="i-lucide-circle-alert"
      title="Impossible de charger les utilisateurs"
      description="Vérifiez votre connexion puis réessayez."
      :actions="[{ label: 'Réessayer', onClick: () => refresh() }]"
    />

    <template v-else-if="data">
      <section
        aria-labelledby="invite-title"
        class="max-w-xl space-y-4"
      >
        <h2
          id="invite-title"
          class="text-xl font-semibold"
        >
          Inviter une personne
        </h2>
        <p class="text-sm text-muted">
          Elle recevra un email pour choisir son mot de passe. Le lien n'est valable qu'une fois et expire.
        </p>
        <UForm
          :schema="inviteSchema"
          :state="invite"
          class="flex flex-col gap-4 sm:flex-row sm:items-end"
          @submit="onInvite"
        >
          <UFormField
            label="Email"
            name="email"
            required
            class="flex-1"
          >
            <UInput
              v-model="invite.email"
              type="email"
              autocomplete="off"
              class="w-full"
            />
          </UFormField>
          <UFormField
            label="Rôle"
            name="role"
            required
          >
            <USelect
              v-model="invite.role"
              :items="roleItems"
              class="w-44"
            />
          </UFormField>
          <UButton
            type="submit"
            label="Inviter"
            icon="i-lucide-send"
            :loading="inviting"
          />
        </UForm>
      </section>

      <section
        aria-labelledby="users-title"
        aria-live="polite"
        class="space-y-4"
      >
        <h2
          id="users-title"
          class="text-xl font-semibold"
        >
          Comptes ({{ data.users.total }})
        </h2>
        <UEmpty
          v-if="data.users.total === 0"
          icon="i-lucide-users"
          title="Aucun compte pour l'instant"
          description="Invitez une première personne avec le formulaire."
        />
        <template v-else>
          <UTable
            :data="data.users.items"
            :columns="columns"
            caption="Comptes de l'application et leurs rôles"
          >
            <template #roles-cell="{ row }">
              <div class="flex flex-wrap gap-1">
                <UBadge
                  v-for="role in row.original.roles"
                  :key="role"
                  :label="roleLabel(role)"
                  variant="subtle"
                />
                <span
                  v-if="row.original.roles.length === 0"
                  class="text-muted"
                >Aucun</span>
              </div>
            </template>
            <template #status-cell="{ row }">
              <UBadge
                :label="row.original.status === 'invited' ? 'Invitation envoyée' : 'Actif'"
                :icon="row.original.status === 'invited' ? 'i-lucide-mail' : 'i-lucide-check'"
                color="neutral"
                :variant="row.original.status === 'invited' ? 'subtle' : 'outline'"
              />
            </template>
            <template #lastSignInAt-cell="{ row }">
              {{ formatDate(row.original.lastSignInAt) }}
            </template>
            <template #actions-cell="{ row }">
              <UButton
                v-if="can('access:manage-roles')"
                variant="outline"
                size="sm"
                icon="i-lucide-user-cog"
                label="Modifier les rôles"
                :aria-label="`Modifier les rôles de ${row.original.email}`"
                @click="startEditing(row.original)"
              />
            </template>
          </UTable>
          <UPagination
            v-if="data.users.total > USERS_PAGE_SIZE"
            v-model:page="page"
            :total="data.users.total"
            :items-per-page="USERS_PAGE_SIZE"
          />
        </template>
      </section>
    </template>

    <UModal
      v-model:open="editOpen"
      title="Modifier les rôles"
      :description="editing?.email"
    >
      <template #body>
        <UCheckboxGroup
          v-model="editedRoles"
          legend="Rôles"
          :items="roleItems"
        />
      </template>
      <template #footer>
        <div class="flex w-full justify-end gap-2">
          <UButton
            variant="ghost"
            label="Annuler"
            @click="editing = null"
          />
          <UButton
            label="Enregistrer"
            :loading="savingRoles"
            :disabled="editedRoles.length === 0"
            @click="saveRoles"
          />
        </div>
      </template>
    </UModal>
  </div>
</template>
