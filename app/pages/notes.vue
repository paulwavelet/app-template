<script setup lang="ts">
// EXAMPLE page: shows the four states every screen must handle (loading, error, empty, success).
import { NOTES_PAGE_SIZE } from '~/composables/useNotes'

useSeoMeta({ title: 'Notes' })

const toast = useToast()
const { page, data, status, error, refresh, createNote } = useNotes()
// UX only: hides the admin link for non-admins. The admin route checks the permission itself.
const { can } = useCurrentUser()
const saving = ref(false)
const form = useTemplateRef('form')

async function onCreate(input: { title: string, body?: string }) {
  saving.value = true
  try {
    await createNote(input)
    form.value?.reset()
    toast.add({ title: 'Note ajoutée', color: 'success', icon: 'i-lucide-check' })
  }
  catch {
    toast.add({ title: 'La note n\'a pas pu être enregistrée', description: 'Vérifiez votre saisie puis réessayez.', color: 'error' })
  }
  finally {
    saving.value = false
  }
}
</script>

<template>
  <div class="grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]">
    <section aria-labelledby="new-note-title">
      <h2
        id="new-note-title"
        class="mb-4 text-xl font-semibold"
      >
        Nouvelle note
      </h2>
      <NotesNoteForm
        ref="form"
        :loading="saving"
        @submit="onCreate"
      />
    </section>

    <section
      aria-labelledby="notes-title"
      aria-live="polite"
    >
      <div class="mb-4 flex flex-wrap items-center justify-between gap-2">
        <h1
          id="notes-title"
          class="text-2xl font-bold"
        >
          Mes notes
        </h1>
        <UButton
          v-if="can('notes:read-all')"
          to="/admin/notes"
          variant="outline"
          icon="i-lucide-shield"
          label="Toutes les notes"
        />
      </div>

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
        description="Ajoutez votre première note avec le formulaire."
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
  </div>
</template>
