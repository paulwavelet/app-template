<script setup lang="ts">
import type { NoteDto } from '~/composables/useNotes'

defineProps<{ notes: NoteDto[] }>()

const dateFormat = new Intl.DateTimeFormat('fr-FR', { dateStyle: 'medium', timeStyle: 'short' })
</script>

<template>
  <ul class="space-y-3">
    <li
      v-for="note in notes"
      :key="note.id"
    >
      <UCard>
        <h3 class="font-semibold">
          {{ note.title }}
        </h3>
        <p
          v-if="note.body"
          class="mt-1 whitespace-pre-line text-muted"
        >
          {{ note.body }}
        </p>
        <p class="mt-2 text-xs text-dimmed">
          <time :datetime="note.createdAt">{{ dateFormat.format(new Date(note.createdAt)) }}</time>
        </p>
      </UCard>
    </li>
  </ul>
</template>
