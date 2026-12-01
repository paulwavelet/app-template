<script setup lang="ts">
// Public page reached from an email link (invitation or password reset), not signed in yet.
// Two kinds of links are accepted:
// - `?token_hash=…&type=invite|recovery` (email templates in docs/operations.md): verified here with verifyOtp;
// - `?code=…` (PKCE reset requested from this browser): exchanged by the Supabase client before the page mounts.
import { z } from 'zod'
import type { AuthFormField, FormSubmitEvent } from '@nuxt/ui'

useSeoMeta({ title: 'Choisir un mot de passe' })

const supabase = useSupabaseClient()
const route = useRoute()
const router = useRouter()
const toast = useToast()

type LinkState = 'checking' | 'ready' | 'invalid'
const linkState = ref<LinkState>('checking')

const linkSchema = z.object({
  token_hash: z.string().min(1).max(512),
  type: z.enum(['invite', 'recovery']),
})

// Client side only: email security scanners that pre-open links do not run it, so they cannot use up the token.
onMounted(async () => {
  const link = linkSchema.safeParse(route.query)
  if (link.success) {
    const { error } = await supabase.auth.verifyOtp({ token_hash: link.data.token_hash, type: link.data.type })
    // The token is single-use: remove it from the address bar and history.
    await router.replace({ query: {} })
    linkState.value = error ? 'invalid' : 'ready'
    return
  }
  const { data } = await supabase.auth.getSession()
  linkState.value = data.session ? 'ready' : 'invalid'
})

const PASSWORD_MIN_LENGTH = 8
const fields: AuthFormField[] = [
  { name: 'password', type: 'password', label: 'Nouveau mot de passe', autocomplete: 'new-password', required: true, description: `${PASSWORD_MIN_LENGTH} caractères minimum.` },
  { name: 'confirmation', type: 'password', label: 'Confirmez le mot de passe', autocomplete: 'new-password', required: true },
]
const schema = z.object({
  password: z.string().min(PASSWORD_MIN_LENGTH, `${PASSWORD_MIN_LENGTH} caractères minimum`).max(72, '72 caractères maximum'),
  confirmation: z.string(),
}).refine(data => data.password === data.confirmation, {
  message: 'Les deux mots de passe ne sont pas identiques',
  path: ['confirmation'],
})
type Schema = z.output<typeof schema>

const saving = ref(false)
const errorMessage = ref<string | null>(null)

const ERROR_MESSAGES: Record<string, string> = {
  same_password: 'Choisissez un mot de passe différent de l\'ancien.',
  weak_password: 'Ce mot de passe est trop facile à deviner. Choisissez-en un plus long ou plus varié.',
  session_not_found: 'Le lien a expiré. Demandez un nouveau lien.',
}

async function onSubmit(event: FormSubmitEvent<Schema>) {
  saving.value = true
  errorMessage.value = null
  const { error } = await supabase.auth.updateUser({ password: event.data.password })
  saving.value = false
  if (error) {
    errorMessage.value = ERROR_MESSAGES[error.code ?? ''] ?? 'Le mot de passe n\'a pas pu être enregistré. Réessayez.'
    return
  }
  toast.add({ title: 'Mot de passe enregistré', description: 'Vous êtes connecté.', color: 'success', icon: 'i-lucide-check' })
  await navigateTo('/')
}
</script>

<template>
  <section
    class="mx-auto max-w-sm space-y-6"
    aria-live="polite"
  >
    <p
      v-if="linkState === 'checking'"
      role="status"
      class="text-center"
    >
      Vérification du lien…
    </p>

    <template v-else-if="linkState === 'invalid'">
      <h1 class="text-2xl font-bold">
        Lien invalide ou expiré
      </h1>
      <UAlert
        color="neutral"
        variant="subtle"
        icon="i-lucide-link-2-off"
        title="Ce lien ne fonctionne plus"
        description="Les liens reçus par email ne servent qu'une fois et expirent. Demandez un nouveau lien. Si vous aviez reçu une invitation, demandez à un administrateur de vous réinviter."
      />
      <UButton
        to="/mot-de-passe-oublie"
        label="Demander un nouveau lien"
        block
      />
    </template>

    <UAuthForm
      v-else
      :as="{ title: 'h1' }"
      title="Choisissez votre mot de passe"
      description="Il vous servira à vous connecter avec votre adresse email."
      icon="i-lucide-lock-keyhole"
      :fields="fields"
      :schema="schema"
      :loading="saving"
      :submit="{ label: 'Enregistrer le mot de passe' }"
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
  </section>
</template>
