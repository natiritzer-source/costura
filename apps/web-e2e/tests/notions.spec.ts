import { expect, test } from '@playwright/test'
import { openGroup } from './group.ts'
import { choose } from './choose.ts'

test('notions: add by category, −/+, filter, duplicate, archive and delete', async ({
  page,
}) => {
  await page.goto('/merceria')
  await expect(page.getByText('Todavía no has cargado mercería.')).toBeVisible()

  // A button: quantity and diameter.
  await page
    .getByRole('link', { name: 'Agregar mercería', exact: true })
    .click()
  await choose(page.getByLabel('Categoría'), 'button')
  await expect(page.getByLabel('Diámetro (mm)')).toBeVisible()
  await page.getByLabel('Cantidad (u)').fill('6')
  await page.getByLabel('Diámetro (mm)').fill('15')
  await page.getByLabel('Tipo').fill('4 agujeros')
  await page.getByLabel('Color', { exact: true }).fill('nácar')
  await openGroup(page, 'Orden y notas')
  await page.getByLabel('Dónde lo guardas').fill('Lata de galletas')
  await page.getByLabel('Etiquetas').fill('camisa')
  await page.getByLabel('Etiquetas').press('Enter')
  await page.getByRole('button', { name: 'Guardar', exact: true }).click()
  await expect(
    page.getByRole('heading', { name: 'Botón 4 agujeros · nácar' }),
  ).toBeVisible()
  await expect(page.getByText('6 u · 15 mm')).toBeVisible()
  await expect(page.getByText('Lata de galletas')).toBeVisible()

  await page.getByRole('button', { name: 'Restar uno' }).click()
  await expect(page.getByText('5 u · 15 mm')).toBeVisible()
  await page.getByRole('button', { name: 'Sumar uno' }).click()
  await expect(page.getByText('6 u · 15 mm')).toBeVisible()

  // A spool of thread: tracked by how full it is; the zipper format switch.
  await page.goto('/merceria/nueva')
  await choose(page.getByLabel('Categoría'), 'thread')
  await expect(page.getByText('Un carretel')).toBeVisible()
  await choose(page.getByLabel('Cuánto queda'), 'half')
  await page.getByLabel('Color', { exact: true }).fill('negro')
  await page.getByRole('button', { name: 'Guardar', exact: true }).click()
  await expect(
    page.getByRole('heading', { name: 'Hilo · negro' }),
  ).toBeVisible()
  await page.getByRole('button', { name: 'Restar uno' }).click()
  await expect(page.getByText('Poco', { exact: true })).toBeVisible()

  await page.goto('/merceria')
  await expect(page.getByText('2 cosas')).toBeVisible()
  await choose(page.getByLabel('Categoría'), 'thread')
  await expect(page.getByText('1 de 2 cosas')).toBeVisible()
  await expect(page.getByRole('link', { name: /Botón/ })).toBeHidden()
  await choose(page.getByLabel('Categoría'), '')
  await choose(page.getByLabel('Etiqueta'), 'camisa')
  await expect(page.getByRole('link', { name: /Hilo/ })).toBeHidden()
  await choose(page.getByLabel('Etiqueta'), '')

  await page.getByRole('link', { name: /Botón 4 agujeros/ }).click()
  await page.getByRole('button', { name: 'Duplicar' }).click()
  await expect(page).toHaveURL(/\/editar$/)
  await page.getByRole('button', { name: 'Guardar cambios' }).click()
  await expect(
    page.getByRole('heading', { name: 'Botón 4 agujeros · nácar (copia)' }),
  ).toBeVisible()
  await page.getByRole('button', { name: 'Archivar' }).click()
  await expect(page.getByText('Archivada', { exact: true })).toBeVisible()

  await page.getByRole('button', { name: 'Eliminar', exact: true }).click()
  await page
    .getByRole('dialog')
    .getByRole('button', { name: 'Eliminar' })
    .click()
  await expect(page).toHaveURL(/\/merceria$/)
  await expect(page.getByText('2 cosas')).toBeVisible()
})

test('fabrics keep where they are stored and tags, and filter by them', async ({
  page,
}) => {
  await page.goto('/telas/nueva')
  await choose(page.getByLabel('Tipo de tela'), 'lino')
  await page.getByLabel('Precio').fill('12.500')
  await openGroup(page, 'Orden y notas')
  await page.getByLabel('Dónde lo guardas').fill('Caja azul')
  await page.getByLabel('Etiquetas').fill('verano')
  await page.getByLabel('Etiquetas').press('Enter')
  await page.getByRole('button', { name: 'Guardar tela' }).click()
  await expect(page.getByText('$ 12.500')).toBeVisible()
  await expect(page.getByText('Caja azul')).toBeVisible()

  await page.goto('/telas/nueva')
  await choose(page.getByLabel('Tipo de tela'), 'denim')
  await page.getByRole('button', { name: 'Guardar tela' }).click()

  await page.goto('/ajustes')
  await page.getByRole('button', { name: 'Hacer una copia ahora' }).click()
  await expect(page.getByText('Todo está copiado.')).toBeVisible()
  await expect(page.getByText(/Última copia:/)).toBeVisible()

  await page.goto('/telas')
  await choose(page.getByLabel('Etiqueta'), 'verano')
  await expect(page.getByRole('link', { name: /Lino/ })).toBeVisible()
  await expect(page.getByRole('link', { name: /Denim/ })).toBeHidden()
})

test('home: totals, latest and the roulette', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByRole('heading', { name: 'Inicio' })).toBeVisible()
  // No fabric in these tests has meters, so the total line is just the count.
  await expect(page.getByRole('link', { name: /^\d+\s*telas?$/ })).toBeVisible()
  await expect(
    page.getByRole('link', { name: /^\d+\s*en mercería$/ }),
  ).toBeVisible()
  await expect(
    page.getByRole('heading', { name: 'Lo último que cargaste' }),
  ).toBeVisible()
  await page.getByRole('button', { name: 'Elegir una tela' }).click()
  await expect(
    page.getByRole('region', { name: 'Ruleta' }).getByRole('link'),
  ).toHaveAttribute('href', /^\/telas\//)
  await expect(page.getByRole('button', { name: 'Elegir otra' })).toBeVisible()
})
