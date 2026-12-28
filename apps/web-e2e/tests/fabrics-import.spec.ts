// Import from a store link. The server's reading of real pages is tested in
// apps/server/test; here the two import answers are simulated in the browser.
// Runs before fabrics.spec, so it deletes what it creates.
import { expect, test } from '@playwright/test'
import { moreAction } from './actions.ts'

const PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAIAAAACCAIAAAD91JpzAAAAEElEQVR4nGOQj48GIgYIBQAW2gNlHAKqUwAAAABJRU5ErkJggg==',
  'base64',
)

test('import a fabric from a store link, review it and save it', async ({
  page,
}) => {
  await page.route('**/api/import/fabric', (route) =>
    route.fulfill({
      json: {
        site: 'komolka.at',
        fabric: {
          name: 'SE Mousseline apricot',
          color: 'Naranja',
          store: 'Komolka',
          storeUrl: 'https://www.komolka.at/stoffe/basics/seide/70537',
          price: 32.8,
          imageUrl: 'https://www.komolka.at/70537.png',
          type: 'gasa',
          composition: [{ fiber: 'seda', percent: 100 }],
          widthCm: 140,
          weight: 'light',
          gsm: null,
          care: 'No lavar. No usar lejía.',
        },
      },
    }),
  )
  await page.route('**/api/import/image', (route) =>
    route.fulfill({ contentType: 'image/png', body: PNG }),
  )

  await page.goto('/telas/nueva')
  await page.getByRole('button', { name: 'Importar' }).click()
  await expect(page.getByText('Pega el link de la tela.')).toBeVisible()
  await page
    .getByLabel('Importar desde un link')
    .fill('https://www.komolka.at/stoffe/basics/seide/70537')
  await page.getByRole('button', { name: 'Importar' }).click()
  await expect(page.getByRole('status')).toContainText(
    'Datos importados de komolka.at: revisa antes de guardar.',
  )

  await expect(page.getByLabel('Nombre', { exact: true })).toHaveValue(
    'SE Mousseline apricot',
  )
  await expect(page.getByLabel('Tipo de tela')).toContainText('Gasa')
  await expect(page.getByLabel('Fibra 1', { exact: true })).toContainText(
    'Seda',
  )
  await expect(page.getByLabel('% de la fibra 1')).toHaveValue('100')
  await expect(page.getByLabel('Ancho (cm)')).toHaveValue('140')
  await expect(page.getByLabel('Color', { exact: true })).toHaveValue('Naranja')
  await expect(page.getByLabel('Lavado y cuidado')).toHaveValue(
    'No lavar. No usar lejía.',
  )
  await expect(page.getByRole('img', { name: /foto/i }).first()).toBeVisible()

  await page.getByRole('button', { name: 'Guardar tela' }).click()
  await expect(
    page.getByRole('heading', { name: 'SE Mousseline apricot' }),
  ).toBeVisible()
  await expect(page.getByText('Seda', { exact: false }).first()).toBeVisible()
  await expect(page.getByText('140 cm').first()).toBeVisible()

  await moreAction(page, 'Eliminar')
  await page
    .getByRole('dialog')
    .getByRole('button', { name: 'Eliminar tela' })
    .click()
  await expect(page).toHaveURL(/\/telas$/)
})

test('a page that cannot be read shows why and leaves the form as it was', async ({
  page,
}) => {
  await page.route('**/api/import/fabric', (route) =>
    route.fulfill({
      status: 504,
      json: { error: 'La tienda tardó demasiado en responder.' },
    }),
  )
  await page.goto('/telas/nueva')
  await page.getByLabel('Color', { exact: true }).fill('rojo')
  await page
    .getByLabel('Importar desde un link')
    .fill('https://lenta.example.com/tela')
  await page.getByRole('button', { name: 'Importar' }).click()
  await expect(
    page.getByText('La tienda tardó demasiado en responder.'),
  ).toBeVisible()
  await expect(page.getByLabel('Color', { exact: true })).toHaveValue('rojo')
  await expect(page.getByRole('status')).toHaveCount(0)
})
