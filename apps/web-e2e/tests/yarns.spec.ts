// Yarns. Makes its own data and deletes it.
import { expect, test } from '@playwright/test'
import { choose } from './choose.ts'

test('yarns: add, meters left, another dye lot, filters, edit, archive and delete', async ({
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
  await page.getByLabel('Lote (partida)').fill('4512')
  await choose(page.getByLabel('Grosor'), '3')
  await expect(
    page.getByText('agujas 3,75–4,5 mm', { exact: false }),
  ).toBeVisible()
  await page.getByRole('button', { name: 'Agregar fibra' }).click()
  await page.getByLabel('Fibra 1', { exact: true }).fill('Merino')
  await page.getByLabel('Metros por ovillo').fill('120')
  await page.getByLabel('Ovillos enteros').fill('3')
  await page.getByLabel('Gramos del empezado').fill('20')
  await expect(
    page.getByText('no se puede contar sin los gramos', { exact: false }),
  ).toBeVisible()
  await page.getByLabel('Gramos por ovillo').fill('cincuenta')
  await page.getByRole('button', { name: 'Guardar lana' }).click()
  await expect(
    page.getByText('Gramos por ovillo: tiene que ser un número', {
      exact: false,
    }),
  ).toBeVisible()
  await page.getByLabel('Gramos por ovillo').fill('50')
  await expect(page.getByText('Te quedan 408 m.')).toBeVisible()
  await page.getByLabel('Precio por ovillo').fill('4,50')
  await page.getByRole('button', { name: 'Guardar lana' }).click()

  await expect(
    page.getByRole('heading', { name: 'Merino suave' }),
  ).toBeVisible()
  await expect(page.getByText('3 ovillos + 20 g')).toBeVisible()
  await expect(page.getByText('408 m en total')).toBeVisible()
  await expect(page.getByText('100 % merino')).toBeVisible()
  await expect(page.getByText('Precio por ovillo')).toBeVisible()
  await expect(page.getByText('A mano en frío', { exact: false })).toBeVisible()
  await page.getByRole('button', { name: 'Restar un ovillo' }).click()
  await expect(page.getByText('288 m en total')).toBeVisible()

  // Another dye lot of the same yarn: the copy asks for its own.
  await page.getByRole('button', { name: 'Duplicar' }).click()
  await expect(page).toHaveURL(/\/editar$/)
  await expect(page.getByLabel('Lote (partida)')).toHaveValue('')
  await expect(page.getByLabel('Fibra 1', { exact: true })).toHaveValue(
    'Merino',
  )
  await page.getByLabel('Nombre').fill('Merino suave')
  await page.getByLabel('Lote (partida)').fill('9001')
  await page.getByLabel('Color', { exact: true }).fill('rojo')
  await page.getByRole('button', { name: 'Guardar cambios' }).click()
  await expect(page.getByText('9001')).toBeVisible()

  await page.goto('/lanas')
  await expect(page.getByText('2 lanas')).toBeVisible()
  await expect(page.getByRole('link', { name: /lote 4512/ })).toBeVisible()
  await choose(page.getByLabel('Color'), 'rojo')
  await expect(page.getByText('1 de 2 lanas')).toBeVisible()
  await expect(page.getByRole('link', { name: /lote 4512/ })).toBeHidden()
  await choose(page.getByLabel('Color'), '')
  await choose(page.getByLabel('Grosor'), '0')
  await expect(page.getByText('Nada coincide con tu búsqueda.')).toBeVisible()
  await page.getByRole('button', { name: 'Limpiar filtros' }).click()
  await choose(page.getByLabel('Fibra'), 'merino')
  await expect(page.getByText('2 lanas')).toBeVisible()

  await page.goto('/')
  await expect(
    page.getByRole('link', { name: /2\s*lanas · quedan 576 m/ }),
  ).toBeVisible()

  for (const lot of ['4512', '9001']) {
    await page.goto('/lanas')
    await page.getByRole('link', { name: new RegExp(`lote ${lot}`) }).click()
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
