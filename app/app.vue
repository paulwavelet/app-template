<script setup lang="ts">
import { fr } from '@nuxt/ui/locale'
</script>

<template>
  <!-- French labels for Nuxt UI's built-in texts (e.g. "Afficher le mot de passe"). -->
  <UApp :locale="fr">
    <NuxtLayout>
      <NuxtPage />
    </NuxtLayout>
  </UApp>
</template>
