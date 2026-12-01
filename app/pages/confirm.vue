<script setup lang="ts">
// Supabase redirects here after an email link (sign-up confirmation, magic link).
const user = useSupabaseUser()
watch(user, () => {
  if (user.value) navigateTo('/notes')
}, { immediate: true })
</script>

<template>
  <p role="status">
    Connexion en cours…
  </p>
</template>
