import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'

// Runs without a real Supabase project: only public pages are visited.

test('home page loads', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByRole('heading', { level: 1, name: 'Bienvenue' })).toBeVisible()
  await expect(page.getByRole('navigation', { name: 'Navigation principale' })).toBeVisible()
})

test('home page has no detectable accessibility violations', async ({ page }) => {
  await page.goto('/')
  const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze()
  expect(results.violations).toEqual([])
})

test('protected pages redirect to the login page', async ({ page }) => {
  await page.goto('/notes')
  await expect(page).toHaveURL(/\/login/)
  await expect(page.getByLabel('Email')).toBeVisible()
})

test('admin pages also require signing in', async ({ page }) => {
  await page.goto('/admin/notes')
  await expect(page).toHaveURL(/\/login/)
})
