<script setup lang="ts">
// EXAMPLE component: accessible form (labels, keyboard submit, inline errors).
import { z } from 'zod'
import type { FormSubmitEvent } from '@nuxt/ui'

const emit = defineEmits<{ submit: [input: { title: string, body?: string }] }>()
defineProps<{ loading?: boolean }>()

// Client-side checks are for comfort only: the server validates again.
const schema = z.object({
  title: z.string().trim().min(1, 'Le titre est obligatoire').max(120, '120 caractères maximum'),
  body: z.string().max(5000, '5000 caractères maximum').optional(),
})
type Schema = z.output<typeof schema>

const state = reactive<{ title: string, body: string }>({ title: '', body: '' })

function onSubmit(event: FormSubmitEvent<Schema>) {
  emit('submit', event.data)
}

function reset() {
  state.title = ''
  state.body = ''
}

defineExpose({ reset })
</script>

<template>
  <UForm
    :schema="schema"
    :state="state"
    class="space-y-4"
    @submit="onSubmit"
  >
    <UFormField
      label="Titre"
      name="title"
      required
    >
      <UInput
        v-model="state.title"
        class="w-full"
        maxlength="120"
      />
    </UFormField>
    <UFormField
      label="Texte"
      name="body"
      hint="Optionnel"
    >
      <UTextarea
        v-model="state.body"
        class="w-full"
        :rows="3"
      />
    </UFormField>
    <UButton
      type="submit"
      label="Ajouter la note"
      icon="i-lucide-plus"
      :loading="loading"
    />
  </UForm>
</template>
