// Admin page /admin/utilisateurs: accounts, invitations, roles. The server checks every permission.
export interface UserAccountDto {
  id: string
  email: string
  roles: string[]
  status: 'invited' | 'active'
  invitedAt: string | null
  lastSignInAt: string | null
}

export interface UserListingDto {
  users: { items: UserAccountDto[], total: number, limit: number, offset: number }
  assignableRoles: string[]
}

export const USERS_PAGE_SIZE = 20

/** French names of the roles. Add an entry when you add a role to server/modules/access/domain/permissions.ts. */
export const ROLE_LABELS: Record<string, string> = {
  admin: 'Administrateur',
  member: 'Membre',
}

export function roleLabel(role: string): string {
  return ROLE_LABELS[role] ?? role
}

export function useUsers() {
  const page = ref(1)
  const query = computed(() => ({ limit: USERS_PAGE_SIZE, offset: (page.value - 1) * USERS_PAGE_SIZE }))
  const { data, status, error, refresh } = useFetch<UserListingDto>('/api/admin/users', { query, watch: [query] })

  async function inviteUser(input: { email: string, role: string }) {
    await $fetch('/api/admin/users/invitations', { method: 'POST', body: input })
    await refresh()
  }

  async function changeRoles(userId: string, roles: string[]) {
    await $fetch(`/api/admin/users/${encodeURIComponent(userId)}/roles`, { method: 'PUT', body: { roles } })
    await refresh()
  }

  return { page, data, status, error, refresh, inviteUser, changeRoles }
}
