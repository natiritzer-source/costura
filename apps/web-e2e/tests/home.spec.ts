import { expect, test } from '@playwright/test'

test('home loads and reaches the server', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByRole('heading', { name: 'Costura' })).toBeVisible()
  await expect(page.getByTestId('server-status')).toContainText(
    'Server conectado',
  )
})

test('unknown routes show the not found page', async ({ page }) => {
  await page.goto('/no-existe')
  await expect(
    page.getByRole('heading', { name: 'Esta página no existe' }),
  ).toBeVisible()
})
