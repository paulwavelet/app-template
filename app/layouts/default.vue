<script setup lang="ts">
const user = useSupabaseUser()
const supabase = useSupabaseClient()
// UX only: hides the admin link for non-admins. The admin routes check the permission themselves.
const { can } = useCurrentUser()

async function signOut() {
  await supabase.auth.signOut()
  await navigateTo('/login')
}
</script>

<template>
  <div class="min-h-dvh flex flex-col">
    <a
      href="#main"
      class="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-50 focus:rounded focus:bg-default focus:px-3 focus:py-2"
    >
      Aller au contenu
    </a>
    <header class="border-b border-default">
      <UContainer class="flex items-center justify-between gap-4 py-3">
        <NuxtLink
          to="/"
          class="font-semibold"
        >
          App
        </NuxtLink>
        <nav
          aria-label="Navigation principale"
          class="flex items-center gap-2"
        >
          <UButton
            to="/notes"
            variant="ghost"
            label="Notes"
          />
          <UButton
            v-if="can('users:manage')"
            to="/admin/utilisateurs"
            variant="ghost"
            icon="i-lucide-users"
            label="Utilisateurs"
          />
          <UButton
            v-if="user"
            variant="outline"
            label="Se déconnecter"
            @click="signOut"
          />
          <UButton
            v-else
            to="/login"
            label="Se connecter"
          />
          <UColorModeButton />
        </nav>
      </UContainer>
    </header>
    <main
      id="main"
      class="flex-1"
    >
      <UContainer class="py-8">
        <slot />
      </UContainer>
    </main>
  </div>
</template>
