// Steps on the project screen (CO-87): it opens to see; «Editar» opens the
// edition and nothing is saved until «Guardar».
import { expect, type Page } from '@playwright/test'

export const startEditing = (page: Page) =>
  page.getByRole('button', { name: 'Editar', exact: true }).click()

// Saves the project and waits for the server.
export async function saveProject(page: Page) {
  const saved = page.waitForResponse(
    (r) =>
      /\/api\/projects(\/|$)/.test(r.url()) &&
      ['PUT', 'POST'].includes(r.request().method()),
  )
  await page
    .getByRole('region', { name: 'Guardar el proyecto' })
    .getByRole('button', { name: /^(Guardar|Crear proyecto)$/ })
    .click()
  expect((await saved).ok()).toBe(true)
  await expect(
    page.getByRole('region', { name: 'Guardar el proyecto' }),
  ).toBeHidden()
}
