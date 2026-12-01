<script setup lang="ts">
import { z } from 'zod'
import type { FormSubmitEvent } from '@nuxt/ui'

useSeoMeta({ title: 'Connexion' })

const supabase = useSupabaseClient()
const user = useSupabaseUser()

const schema = z.object({
  email: z.email('Adresse email invalide'),
  password: z.string().min(8, '8 caractères minimum'),
})
type Schema = z.output<typeof schema>

const state = reactive({ email: '', password: '' })
const loading = ref(false)
const errorMessage = ref<string | null>(null)

watchEffect(() => {
  if (user.value) navigateTo('/notes')
})

async function onSubmit(event: FormSubmitEvent<Schema>) {
  loading.value = true
  errorMessage.value = null
  const { error } = await supabase.auth.signInWithPassword(event.data)
  loading.value = false
  if (error) errorMessage.value = 'Email ou mot de passe incorrect.'
}
</script>

<template>
  <section class="mx-auto max-w-sm space-y-6">
    <h1 class="text-2xl font-bold">
      Connexion
    </h1>
    <UAlert
      v-if="errorMessage"
      color="error"
      icon="i-lucide-circle-alert"
      :title="errorMessage"
      role="alert"
    />
    <UForm
      :schema="schema"
      :state="state"
      class="space-y-4"
      @submit="onSubmit"
    >
      <UFormField
        label="Email"
        name="email"
        required
      >
        <UInput
          v-model="state.email"
          type="email"
          autocomplete="email"
          class="w-full"
        />
      </UFormField>
      <UFormField
        label="Mot de passe"
        name="password"
        required
      >
        <UInput
          v-model="state.password"
          type="password"
          autocomplete="current-password"
          class="w-full"
        />
      </UFormField>
      <UButton
        type="submit"
        label="Se connecter"
        :loading="loading"
        block
      />
    </UForm>
    <p class="text-center text-sm">
      <ULink
        to="/mot-de-passe-oublie"
        class="text-primary font-medium"
      >
        Mot de passe oublié ?
      </ULink>
    </p>
    <p class="text-center text-sm text-muted">
      Pas encore de compte ? Demandez une invitation à un administrateur.
    </p>
  </section>
</template>
