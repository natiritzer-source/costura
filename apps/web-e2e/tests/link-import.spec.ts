// Add yarns, notions and spools from a store link (CO-101). The reading of real
// pages is tested in apps/server/test; here its answers are simulated.
import { expect, test } from '@playwright/test'
import { openGroup } from './group.ts'

const PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAIAAAACCAIAAAD91JpzAAAAEElEQVR4nGOQj48GIgYIBQAW2gNlHAKqUwAAAABJRU5ErkJggg==',
  'base64',
)
const common = {
  store: 'Hobbii',
  storeUrl: 'https://hobbii.de/products/x',
  price: 3.65,
  imageUrl: 'https://hobbii.de/x.png',
}

test('import a yarn, review it and save it', async ({ page }) => {
  await page.route('**/api/import/yarn', (route) =>
    route.fulfill({
      json: {
        site: 'hobbii.de',
        yarn: {
          ...common,
          name: 'Importada',
          brand: 'Hobbii',
          color: '',
          thickness: 3,
          composition: [{ fiber: 'merino', percent: 100 }],
          ballGrams: 50,
          needles: '4–4,5',
          hook: '',
          gaugeStitches: 22,
          gaugeRows: null,
          care: '',
          wash: 'hand',
        },
      },
    }),
  )
  await page.route('**/api/import/image', (route) =>
    route.fulfill({ contentType: 'image/png', body: PNG }),
  )
  await page.goto('/lanas/nueva')
  await page.getByLabel('Importar desde un link').fill(common.storeUrl)
  await page.getByRole('button', { name: 'Importar' }).click()
  await expect(page.getByRole('status')).toContainText(
    'Datos importados de hobbii.de: revisa antes de guardar.',
  )
  await expect(page.getByLabel('Marca', { exact: true })).toHaveValue('Hobbii')
  await expect(page.getByLabel('Gramos por ovillo')).toHaveValue('50')
  await expect(page.getByLabel('Precio por ovillo')).toHaveValue('3,65')
  await expect(page.getByLabel('Link de la tienda')).toHaveValue(
    common.storeUrl,
  )
  await expect(page.getByRole('img', { name: /foto/i }).first()).toBeVisible()
  await openGroup(page, 'Cómo es')
  await expect(page.getByLabel('Grosor')).toContainText('Ligera (DK)')
  await page.getByRole('button', { name: 'Guardar lana' }).click()
  await expect(page.getByRole('heading', { name: 'Importada' })).toBeVisible()
  const id = page.url().split('/').pop()
  const saved = await (await page.request.get(`/api/yarns/${id}`)).json()
  expect(saved).toMatchObject({
    composition: [{ fiber: 'merino', percent: 100 }],
    needles: '4–4,5',
    gaugeStitches: 22,
    wash: 'hand',
    store: 'Hobbii',
  })
  await page.request.delete(`/api/yarns/${id}`)
})

test('import a notion with its category and measures', async ({ page }) => {
  await page.route('**/api/import/notion', (route) =>
    route.fulfill({
      json: {
        site: 'prym.com',
        notion: {
          ...common,
          imageUrl: '',
          name: 'Botón importado',
          color: 'Plateado',
          category: 'button',
          format: null,
          quantity: 3,
          length: null,
          meters: null,
          width: 15,
          details: { material: 'metal' },
        },
      },
    }),
  )
  await page.goto('/merceria/nueva')
  await page.getByLabel('Importar desde un link').fill(common.storeUrl)
  await page.getByRole('button', { name: 'Importar' }).click()
  await expect(
    page.getByLabel('Categoría').and(page.locator('button')),
  ).toContainText('Botón')
  await expect(page.getByLabel('Material', { exact: true })).toHaveValue(
    'metal',
  )
  await expect(page.getByLabel('Diámetro (mm)')).toHaveValue('15')
  await page.getByRole('button', { name: 'Guardar', exact: true }).click()
  await expect(
    page.getByRole('heading', { name: 'Botón importado' }),
  ).toBeVisible()
  const id = page.url().split('/').pop()
  await page.request.delete(`/api/notions/${id}`)
})

test('a spool uses the same card, and its link is kept', async ({ page }) => {
  await page.route('**/api/import/filament', (route) =>
    route.fulfill({
      json: {
        site: 'prusa3d.com',
        filament: {
          ...common,
          name: 'Prusament',
          brand: 'Prusa',
          material: 'pla',
          color: '',
          diameter: 1.75,
          netGrams: 750,
        },
      },
    }),
  )
  await page.goto('/filamentos/nuevo')
  await page.getByLabel('Importar desde un link').fill(common.storeUrl)
  await page.getByRole('button', { name: 'Importar' }).click()
  await expect(page.getByRole('status')).toContainText('Traje de prusa3d.com')
  await expect(page.getByLabel('Gramos', { exact: true })).toHaveValue('750')
  await page.getByRole('button', { name: 'Guardar filamento' }).click()
  await expect(page.getByRole('heading', { name: 'Prusament' })).toBeVisible()
  const id = page.url().split('/').pop()
  const saved = await (await page.request.get(`/api/filaments/${id}`)).json()
  expect(saved.storeUrl).toBe(common.storeUrl)
  await page.request.delete(`/api/filaments/${id}`)
})

test('a shop that cannot be read says how to go on, and keeps what you wrote', async ({
  page,
}) => {
  await page.route('**/api/import/yarn', (route) =>
    route.fulfill({
      status: 422,
      json: { error: 'La tienda no deja leer esa página.' },
    }),
  )
  await page.goto('/lanas/nueva')
  await page.getByLabel('Color', { exact: true }).fill('rojo')
  await page.getByLabel('Importar desde un link').fill('https://x.com/lana')
  await page.getByRole('button', { name: 'Importar' }).click()
  await expect(
    page.getByText(
      'La tienda no deja leer esa página. Completa los datos a mano; el link va en «Link de la tienda».',
    ),
  ).toBeVisible()
  await expect(page.getByLabel('Color', { exact: true })).toHaveValue('rojo')
})
