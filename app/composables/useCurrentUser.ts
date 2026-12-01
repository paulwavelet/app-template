// Who is signed in and what he may do, from GET /api/me.
// UX ONLY: use `can()` to hide buttons or links a user cannot use. It is NOT security:
// every server route checks its own permission (requirePermission), and RLS protects the data.
export interface CurrentUserDto {
  id: string
  roles: string[]
  permissions: string[]
}

export function useCurrentUser() {
  const user = useSupabaseUser()
  const { data, status, error, refresh } = useFetch<CurrentUserDto>('/api/me', {
    key: 'current-user',
    // Only ask when signed in; refetch when the session changes.
    immediate: !!user.value,
    watch: [user],
  })

  function can(permission: string): boolean {
    return data.value?.permissions.includes(permission) ?? false
  }

  return { me: data, status, error, refresh, can }
}
