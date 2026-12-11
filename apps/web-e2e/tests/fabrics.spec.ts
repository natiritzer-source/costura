import { expect, test } from '@playwright/test'

test('add, edit and delete a fabric', async ({ page }) => {
  await page.goto('/')
  await expect(page).toHaveURL(/\/telas$/)
  await expect(page.getByText('Todavía no has cargado telas.')).toBeVisible()

  await page.getByRole('link', { name: 'Agregar tela', exact: true }).click()
  await page.getByLabel('Tipo de tela').selectOption('lino')
  await page.getByRole('button', { name: 'Agregar fibra' }).click()
  await page.getByLabel('Fibra 1', { exact: true }).selectOption('lino')
  await page.getByLabel('% de la fibra 1').fill('100')
  await page.getByLabel('Color', { exact: true }).fill('azul marino')
  await page.getByLabel('Metros (largo)').fill('2,5')
  await page.getByLabel('Ancho (cm)').fill('140')
  // Suggestions follow the type and composition.
  await expect(page.getByLabel(/^Facilidad/)).toHaveValue(
    'medium',
  )
  await expect(page.getByLabel('Lavado y cuidado')).toHaveValue(/30 °C/)
  await expect(page.getByText('Camisa · Pantalón ancho')).toBeVisible()
  await page.getByRole('button', { name: 'Guardar tela' }).click()

  await expect(
    page.getByRole('heading', { name: 'Lino · azul marino' }),
  ).toBeVisible()
  await expect(page.getByText('2,5 m × 140 cm')).toBeVisible()
  await expect(page.getByText('sugerido').first()).toBeVisible()

  await page.getByRole('link', { name: 'Mis telas' }).first().click()
  await page.getByLabel('Buscar').fill('azul')
  await expect(
    page.getByRole('link', { name: /Lino · azul marino/ }),
  ).toBeVisible()
  await page.getByLabel('Buscar').fill('rojo')
  await expect(
    page.getByText('Ninguna tela coincide con «rojo».'),
  ).toBeVisible()
  await page.getByRole('button', { name: 'Limpiar búsqueda' }).click()
  await page.getByRole('link', { name: /Lino · azul marino/ }).click()

  await page.getByRole('link', { name: 'Editar' }).click()
  await page.getByLabel('Color', { exact: true }).fill('verde')
  await page.getByLabel(/^Facilidad/).selectOption('easy')
  await page.getByRole('button', { name: 'Guardar cambios' }).click()
  await expect(
    page.getByRole('heading', { name: 'Lino · verde' }),
  ).toBeVisible()
  await expect(page.getByText('tuyo')).toBeVisible()

  await page.getByRole('button', { name: 'Eliminar', exact: true }).click()
  const dialog = page.getByRole('dialog', { name: '¿Eliminar Lino · verde?' })
  await expect(dialog).toBeVisible()
  await dialog.getByRole('button', { name: 'Eliminar tela' }).click()
  await expect(page).toHaveURL(/\/telas$/)
  await expect(page.getByText('Todavía no has cargado telas.')).toBeVisible()
})

test('a fabric that does not exist shows a way back', async ({ page }) => {
  await page.goto('/telas/no-existe')
  await expect(
    page.getByRole('heading', { name: 'Esta tela no existe' }),
  ).toBeVisible()
  await expect(page.getByRole('link', { name: 'Ir a Mis telas' })).toBeVisible()
})

test('unknown routes show the not found page', async ({ page }) => {
  await page.goto('/no-existe')
  await expect(
    page.getByRole('heading', { name: 'Esta página no existe' }),
  ).toBeVisible()
})
