import type { Page } from '@playwright/test'

// Opens a closed group of a long form (components/FormGroup.tsx).
export const openGroup = (page: Page, title: string) =>
  page.locator('summary').filter({ hasText: title }).click()
