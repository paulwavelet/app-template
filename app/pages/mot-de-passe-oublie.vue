<script setup lang="ts">
// Public page. Supabase Auth sends the reset email; the link leads to /nouveau-mot-de-passe.
import { z } from 'zod'
import type { AuthFormField, FormSubmitEvent } from '@nuxt/ui'

useSeoMeta({ title: 'Mot de passe oublié' })

const supabase = useSupabaseClient()
const { siteUrl } = useRuntimeConfig().public

const fields: AuthFormField[] = [{
  name: 'email',
  type: 'email',
  label: 'Email',
  autocomplete: 'email',
  required: true,
}]
const schema = z.object({
  email: z.email('Adresse email invalide'),
})
type Schema = z.output<typeof schema>

const loading = ref(false)
const sent = ref(false)
const errorMessage = ref<string | null>(null)

async function onSubmit(event: FormSubmitEvent<Schema>) {
  loading.value = true
  errorMessage.value = null
  const { error } = await supabase.auth.resetPasswordForEmail(event.data.email, {
    // From configuration, never from the page URL (no open redirect).
    redirectTo: new URL('/nouveau-mot-de-passe', siteUrl).toString(),
  })
  loading.value = false
  // Same answer whether an account exists or not: never reveal who has an account.
  if (!error) sent.value = true
  else if (error.status === 429) errorMessage.value = 'Trop de demandes. Réessayez dans quelques minutes.'
  else errorMessage.value = 'La demande n\'a pas pu être envoyée. Réessayez dans un instant.'
}
</script>

<template>
  <section class="mx-auto max-w-sm space-y-6">
    <UAlert
      v-if="sent"
      color="success"
      icon="i-lucide-mail-check"
      title="Demande envoyée"
      description="Si un compte existe pour cette adresse, vous allez recevoir un email avec un lien pour choisir un nouveau mot de passe. Pensez à vérifier vos indésirables."
      role="status"
    />
    <UAuthForm
      v-else
      :as="{ title: 'h1' }"
      title="Mot de passe oublié"
      description="Indiquez votre email : nous vous enverrons un lien pour choisir un nouveau mot de passe."
      icon="i-lucide-key-round"
      :fields="fields"
      :schema="schema"
      :loading="loading"
      :submit="{ label: 'Envoyer le lien' }"
      @submit="onSubmit"
    >
      <template
        v-if="errorMessage"
        #validation
      >
        <UAlert
          color="error"
          icon="i-lucide-circle-alert"
          :title="errorMessage"
          role="alert"
        />
      </template>
    </UAuthForm>
    <p class="text-center text-sm">
      <ULink
        to="/login"
        class="text-primary font-medium"
      >
        Retour à la connexion
      </ULink>
    </p>
  </section>
</template>
