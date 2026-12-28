// Yarns. Makes its own data and deletes it.
import { expect, test } from '@playwright/test'
import { choose } from './choose.ts'
import { openGroup } from './group.ts'

test('yarns: add, grams left, another colour, filters, edit, archive and delete', async ({
  page,
}) => {
  await page.goto('/lanas')
  await expect(page.getByText('Todavía no has cargado lanas.')).toBeVisible()
  await page.getByRole('link', { name: 'Agregar lana', exact: true }).click()

  await page.getByRole('button', { name: 'Guardar lana' }).click()
  await expect(
    page.getByText('Escribe el nombre, la marca o el color.'),
  ).toBeVisible()

  await page.getByLabel('Nombre').fill('Merino suave')
  await page.getByLabel('Marca').fill('Ovejita')
  await page.getByLabel('Color', { exact: true }).fill('verde musgo')
  await openGroup(page, 'Cómo es')
  await choose(page.getByLabel('Grosor'), '3')
  await expect(
    page.getByText('agujas 3,75–4,5 mm', { exact: false }),
  ).toBeVisible()
  await page.getByRole('button', { name: 'Agregar fibra' }).click()
  await page.getByLabel('Fibra 1', { exact: true }).fill('Merino')
  await page.getByLabel('Cantidad de ovillos').fill('3')
  await page.getByLabel('Gramos por ovillo').fill('cincuenta')
  // Closed, the error opens it again.
  await openGroup(page, 'Cantidad y compra')
  await expect(page.getByLabel('Gramos por ovillo')).toBeHidden()
  await page.getByRole('button', { name: 'Guardar lana' }).click()
  await expect(
    page.getByText('Gramos por ovillo: tiene que ser un número', {
      exact: false,
    }),
  ).toBeVisible()
  await page.getByLabel('Gramos por ovillo').fill('50')
  await expect(page.getByText('Tienes 150 g en total.')).toBeVisible()
  await page.getByLabel('Precio por ovillo').fill('4,50')
  await page.getByRole('button', { name: 'Guardar lana' }).click()

  await expect(
    page.getByRole('heading', { name: 'Merino suave' }),
  ).toBeVisible()
  await expect(page.getByText('3 ovillos', { exact: true })).toBeVisible()
  await expect(page.getByText('150 g en total')).toBeVisible()
  await expect(page.getByText('100 % merino')).toBeVisible()
  await expect(page.getByText('Precio por ovillo')).toBeVisible()
  await expect(page.getByText('A mano en frío', { exact: false })).toBeVisible()
  await page.getByRole('button', { name: 'Restar un ovillo' }).click()
  await expect(page.getByText('100 g en total')).toBeVisible()

  // Another colour of the same yarn, from a copy.
  await page.getByRole('button', { name: 'Duplicar' }).click()
  await expect(page).toHaveURL(/\/editar$/)
  await expect(page.getByLabel('Fibra 1', { exact: true })).toHaveValue(
    'Merino',
  )
  await page.getByLabel('Nombre').fill('Merino suave')
  await page.getByLabel('Color', { exact: true }).fill('rojo')
  await page.getByRole('button', { name: 'Guardar cambios' }).click()
  await expect(page.getByText('rojo', { exact: true })).toBeVisible()

  await page.goto('/lanas')
  await expect(page.getByText('2 lanas')).toBeVisible()
  await expect(page.getByRole('link', { name: /verde musgo/ })).toBeVisible()
  await choose(page.getByLabel('Color'), 'rojo')
  await expect(page.getByText('1 de 2 lanas')).toBeVisible()
  await expect(page.getByRole('link', { name: /verde musgo/ })).toBeHidden()
  await choose(page.getByLabel('Color'), '')
  await choose(page.getByLabel('Grosor'), '0')
  await expect(page.getByText('Nada coincide con tu búsqueda.')).toBeVisible()
  await page.getByRole('button', { name: 'Limpiar filtros' }).click()
  await choose(page.getByLabel('Fibra'), 'merino')
  await expect(page.getByText('2 lanas')).toBeVisible()

  await page.goto('/')
  await expect(
    page.getByRole('link', { name: /2\s*lanas · quedan 200 g/ }),
  ).toBeVisible()

  for (const color of ['verde musgo', 'rojo']) {
    await page.goto('/lanas')
    await page.getByRole('link', { name: new RegExp(color) }).click()
    await page.getByRole('button', { name: 'Archivar' }).click()
    await expect(page.getByText('Archivada', { exact: true })).toBeVisible()
    await page.getByRole('button', { name: 'Eliminar', exact: true }).click()
    await page
      .getByRole('dialog')
      .getByRole('button', { name: 'Eliminar' })
      .click()
    await expect(page).toHaveURL(/\/lanas$/)
  }
  await expect(page.getByText('Todavía no has cargado lanas.')).toBeVisible()
})

test('what the form no longer asks is kept when a yarn is edited', async ({
  page,
}) => {
  const { YARN_DEFAULTS } =
    await import('../../web/src/features/yarns/types.ts')
  const old = {
    colorNumber: '204',
    dyeLot: '4512',
    ballMeters: 120,
    looseGrams: 20,
    myStitches: 22,
    myRows: 30,
    myNeedles: '4',
  }
  const made = await page.request.post('/api/yarns', {
    data: { ...YARN_DEFAULTS, ...old, name: 'Vieja', balls: 2, ballGrams: 50 },
  })
  const { id } = await made.json()
  await page.goto(`/lanas/${id}/editar`)
  for (const label of [
    'Número de color',
    'Lote (partida)',
    'Metros por ovillo',
    'Gramos del empezado',
    'Tus puntos',
    'Tus vueltas',
    'Agujas de tu muestra (mm)',
  ])
    await expect(page.getByLabel(label)).toHaveCount(0)
  await page.getByLabel('Color', { exact: true }).fill('gris')
  await page.getByRole('button', { name: 'Guardar cambios' }).click()
  await expect(page).toHaveURL(new RegExp(`/lanas/${id}$`))
  const saved = await (await page.request.get(`/api/yarns/${id}`)).json()
  expect(saved).toMatchObject({ ...old, color: 'gris' })
  await page.request.delete(`/api/yarns/${id}`)
})
