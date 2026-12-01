import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'

// Runs without a real Supabase project (placeholder URL): only what happens before Supabase answers is checked.
// Sending emails, verifying links and saving a password need a Supabase dev project and are tested by hand.

test('the login page links to the forgotten password page', async ({ page }) => {
  await page.goto('/login')
  await page.getByRole('link', { name: 'Mot de passe oublié ?' }).click()
  await expect(page).toHaveURL(/\/mot-de-passe-oublie$/)
  await expect(page.getByRole('heading', { level: 1, name: 'Mot de passe oublié' })).toBeVisible()
})

test('the forgotten password page is public and validates the email before sending anything', async ({ page }) => {
  await page.goto('/mot-de-passe-oublie')
  await expect(page).toHaveURL(/\/mot-de-passe-oublie$/)
  await page.getByLabel('Email').fill('pas-un-email')
  await page.getByRole('button', { name: 'Envoyer le lien' }).click()
  await expect(page.getByText('Adresse email invalide')).toBeVisible()
})

test('the new password page is public and explains an invalid link', async ({ page }) => {
  await page.goto('/nouveau-mot-de-passe')
  await expect(page).toHaveURL(/\/nouveau-mot-de-passe$/)
  await expect(page.getByRole('heading', { level: 1, name: 'Lien invalide ou expiré' })).toBeVisible()
  await expect(page.getByRole('link', { name: 'Demander un nouveau lien' })).toHaveAttribute('href', '/mot-de-passe-oublie')
})

test('a link that cannot be verified is refused and removed from the address bar', async ({ page }) => {
  await page.goto('/nouveau-mot-de-passe?token_hash=not-a-real-token&type=invite')
  await expect(page.getByRole('heading', { level: 1, name: 'Lien invalide ou expiré' })).toBeVisible({ timeout: 20_000 })
  await expect(page).toHaveURL(/\/nouveau-mot-de-passe$/)
})

test('the user management page requires signing in', async ({ page }) => {
  await page.goto('/admin/utilisateurs')
  await expect(page).toHaveURL(/\/login/)
})

for (const path of ['/login', '/mot-de-passe-oublie', '/nouveau-mot-de-passe']) {
  test(`${path} has no detectable accessibility violations`, async ({ page }) => {
    await page.goto(path)
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
    const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze()
    expect(results.violations).toEqual([])
  })
}
