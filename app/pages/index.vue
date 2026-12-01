<script setup lang="ts">
useSeoMeta({ title: 'Accueil' })
</script>

<template>
  <section class="max-w-2xl space-y-4">
    <h1 class="text-3xl font-bold">
      Bienvenue
    </h1>
    <p class="text-muted">
      Cette application a été créée à partir du repo modèle. Remplacez cette page par l'accueil de votre application.
    </p>
    <UButton
      to="/notes"
      label="Voir l'exemple Notes"
      trailing-icon="i-lucide-arrow-right"
    />
  </section>
</template>
