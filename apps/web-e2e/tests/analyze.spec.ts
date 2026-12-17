// CO-88: «Analizar» reads the project's link and fills what is empty. The
// page is answered here: the tests never touch the network.
import { expect, test, type Page } from '@playwright/test'
import { saveProject } from './project.ts'

const PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
  'base64',
)
const URL_BATA = 'https://patrones.com/bata-rubi'

async function answer(page: Page, status: number, json: unknown) {
  await page.route('**/api/import/project', (route) =>
    route.fulfill({ status, json }),
  )
  await page.route('**/api/import/image', (route) =>
    route.fulfill({ status: 200, contentType: 'image/png', body: PNG }),
  )
  await page.route('**/api/import/cover', (route) =>
    route.fulfill({ status: 200, json: { imageUrl: '' } }),
  )
}

const link = (page: Page) =>
  page.getByRole('textbox', { name: 'Link al proyecto' })
const status = (page: Page) =>
  page.getByRole('region', { name: 'Link al proyecto' }).getByRole('status')

test('analyzing the link fills the empty fields and the pattern', async ({
  page,
}) => {
  await answer(page, 200, {
    site: 'patrones.com',
    page: {
      title: 'Bata Rubí',
      description: 'Bata cruzada con cinturón.',
      imageUrl: 'https://patrones.com/bata.jpg',
    },
  })
  await page.goto('/proyectos/nuevo')
  const analyze = page.getByRole('button', { name: 'Analizar' })
  await expect(analyze).toBeDisabled()
  await link(page).fill(URL_BATA)
  await analyze.click()
  await expect(status(page)).toContainText('Revisa y toca')
  await expect(page.getByLabel('Título')).toHaveValue('Bata Rubí')
  await expect(page.getByLabel('Descripción')).toHaveValue(
    'Bata cruzada con cinturón.',
  )
  const patterns = page.getByRole('region', { name: 'Patrones' })
  await expect(patterns.getByText('Bata Rubí', { exact: true })).toBeVisible()
  await expect(page.getByRole('button', { name: /^Quitar la foto/ })).toHaveCount(
    1,
  )
  // Analyzing again adds nothing twice.
  await analyze.click()
  await expect(status(page)).toContainText('Revisa y toca')
  await expect(patterns.getByText('Bata Rubí', { exact: true })).toHaveCount(1)
  await saveProject(page)
  await expect(page.getByRole('heading', { name: 'Bata Rubí' })).toBeVisible()
  await page.request.delete(`/api/projects/${page.url().split('/').at(-1)}`)
})

test('what was written stays, and a page that cannot be read says so', async ({
  page,
}) => {
  await answer(page, 422, { error: 'Esta página no deja que Costura la lea.' })
  await page.goto('/proyectos/nuevo')
  await page.getByLabel('Título').fill('Mi llavero')
  await page.getByLabel('Impresión 3D').check()
  await link(page).fill('https://makerworld.com/en/models/3057503-airtag')
  await page.getByRole('button', { name: 'Analizar' }).click()
  await expect(status(page)).toHaveText(
    'Esta página no deja que Costura la lea. Completa el resto a mano.',
  )
  await expect(page.getByLabel('Título')).toHaveValue('Mi llavero')
  await expect(link(page)).toHaveValue(
    'https://makerworld.com/en/models/3057503-airtag',
  )
})
