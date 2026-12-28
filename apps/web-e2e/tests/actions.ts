import type { Page } from '@playwright/test'

// Duplicar, Archivar… are in the «Más acciones» menu of an item's page (CO-102).
export async function moreAction(page: Page, name: string) {
  await page.getByRole('button', { name: 'Más acciones' }).click()
  await page.getByRole('menuitem', { name, exact: true }).click()
}
