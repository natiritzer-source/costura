import type { Locator, Page } from '@playwright/test'

// Picks an option of the app's own drop-down list (components/Select.tsx).
export async function choose(
  scope: Page | Locator,
  label: string,
  option: string,
) {
  await scope.getByRole('button', { name: label }).click()
  const page = 'page' in scope ? scope.page() : scope
  await page
    .getByRole('listbox')
    .getByRole('option', { name: option, exact: true })
    .click()
}
