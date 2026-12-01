<script setup lang="ts">
// EXAMPLE admin page. The server refuses non-admins (403); the page just explains it nicely.
import { NOTES_PAGE_SIZE, type NotesPage } from '~/composables/useNotes'

useSeoMeta({ title: 'Toutes les notes' })

const page = ref(1)
const query = computed(() => ({ limit: NOTES_PAGE_SIZE, offset: (page.value - 1) * NOTES_PAGE_SIZE }))
const { data, status, error, refresh } = useFetch<NotesPage>('/api/admin/notes', { query, watch: [query] })
const forbidden = computed(() => error.value?.statusCode === 403)
</script>

<template>
  <section
    aria-labelledby="all-notes-title"
    aria-live="polite"
  >
    <h1
      id="all-notes-title"
      class="mb-4 text-2xl font-bold"
    >
      Toutes les notes
    </h1>

    <div
      v-if="status === 'pending'"
      class="space-y-3"
      role="status"
      aria-label="Chargement des notes"
    >
      <USkeleton
        v-for="i in 3"
        :key="i"
        class="h-20 w-full"
      />
    </div>

    <UAlert
      v-else-if="forbidden"
      color="warning"
      icon="i-lucide-lock"
      title="Accès réservé aux administrateurs"
      description="Demandez à un administrateur si vous avez besoin de cette page."
    />

    <UAlert
      v-else-if="error"
      color="error"
      icon="i-lucide-circle-alert"
      title="Impossible de charger les notes"
      description="Vérifiez votre connexion puis réessayez."
      :actions="[{ label: 'Réessayer', onClick: () => refresh() }]"
    />

    <UEmpty
      v-else-if="!data || data.total === 0"
      icon="i-lucide-notebook"
      title="Aucune note pour l'instant"
      description="Les notes de tous les utilisateurs apparaîtront ici."
    />

    <template v-else>
      <NotesNoteList :notes="data.items" />
      <UPagination
        v-if="data.total > NOTES_PAGE_SIZE"
        v-model:page="page"
        :total="data.total"
        :items-per-page="NOTES_PAGE_SIZE"
        class="mt-6"
      />
    </template>
  </section>
</template>
