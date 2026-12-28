import { expect, type Locator } from '@playwright/test'

// Picks an option of the app's own drop-down list (components/Select.tsx), by its
// value or by its text, like Playwright's selectOption does with a <select>.
export async function choose(
  list: Locator,
  option: string | { label: string },
) {
  // HeroUI keeps a hidden <select> with the same label: only the visible button.
  await list.and(list.page().locator('button[aria-haspopup=listbox]')).click()
  const open = list.page().getByRole('listbox')
  await (
    typeof option === 'string'
      ? open.locator(`[data-key="${option || '__empty__'}"]`)
      : open.getByRole('option', { name: option.label, exact: true })
  ).click()
  // Closed for real, so what comes next does not meet it on its way out.
  await expect(open).toHaveCount(0)
}
