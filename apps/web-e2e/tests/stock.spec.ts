import { expect, test } from '@playwright/test'

// CO-41, CO-42 and CO-43: how a fabric is, its meter log and scraps, the quick
// form and the wish list. Leaves no fabrics behind for the specs after it.
test.afterAll(async ({ request }) => {
  const fabrics = (await (await request.get('/api/fabrics')).json()) as {
    id: string
  }[]
  for (const f of fabrics) await request.delete(`/api/fabrics/${f.id}`)
})

test('weave, print and stretch are saved, shown and filtered', async ({
  page,
}) => {
  await page.goto('/telas/nueva')
  await page.getByRole('button', { name: 'Completa' }).click()
  await page.getByLabel('Nombre').fill('Rayado de prueba')
  await page.getByLabel('Tipo de tela').selectOption('jersey')
  await page.getByLabel('Metros (largo)').fill('2')
  await page.getByLabel('Tejido').selectOption('punto')
  await page.getByLabel('Estampado').selectOption('rayas')
  await page.getByLabel('Elasticidad (%)').fill('30')
  await page.getByLabel('Caída').selectOption('fluid')
  await page.getByLabel('Transparencia').selectOption('opaque')
  await page.getByRole('button', { name: 'Guardar tela' }).click()

  await expect(page.getByText('Punto (jersey)')).toBeVisible()
  await expect(page.getByText('Rayas')).toBeVisible()
  await expect(page.getByText('Estira 30%')).toBeVisible()
  await expect(page.getByText('Mucha caída (fluida) · Opaca')).toBeVisible()

  await page.goto('/telas')
  await page.getByLabel('Buscar en telas').fill('rayado de prueba')
  await page.getByRole('button', { name: 'Más filtros' }).click()
  await page.getByLabel('Elasticidad').selectOption('no')
  await expect(
    page.getByText('Ninguna tela coincide con tu búsqueda.'),
  ).toBeVisible()
  await page.getByLabel('Elasticidad').selectOption('yes')
  await expect(
    page.getByRole('link', { name: /Rayado de prueba/ }),
  ).toBeVisible()
})

test('the meter log adds and subtracts, and a scrap goes back to meters', async ({
  page,
}) => {
  await page.goto('/telas')
  await page.getByLabel('Buscar en telas').fill('rayado de prueba')
  await page.getByRole('link', { name: /Rayado de prueba/ }).click()
  await expect(page.getByText(/Tienes 2 m/)).toBeVisible()

  await page.getByRole('textbox', { name: 'Metros', exact: true }).fill('1,5')
  await page.getByLabel('Nota (opcional)').fill('Saldo de la feria')
  await page.getByRole('button', { name: 'Anotar' }).click()
  await expect(page.getByText(/Tienes 3,5 m/)).toBeVisible()

  await page.getByLabel('Qué pasó').selectOption('used')
  await page.getByRole('textbox', { name: 'Metros', exact: true }).fill('0,5')
  await page.getByRole('button', { name: 'Anotar' }).click()
  await expect(page.getByText(/Tienes 3 m/)).toBeVisible()
  await expect(page.getByText('−0,5 m')).toBeVisible()

  // Edit the first entry: 1,5 becomes 2.
  await page
    .getByRole('button', { name: /^Editar la entrada/ })
    .last()
    .click()
  await page
    .getByRole('textbox', { name: 'Metros', exact: true })
    .first()
    .fill('2')
  await page.getByRole('button', { name: 'Guardar', exact: true }).click()
  await expect(page.getByText(/Tienes 3,5 m/)).toBeVisible()

  await page
    .getByRole('button', { name: /^Borrar la entrada/ })
    .first()
    .click()
  await expect(page.getByText(/Tienes 4 m/)).toBeVisible()

  await page.getByRole('button', { name: 'Reiniciar el registro' }).click()
  await page.getByRole('button', { name: 'Reiniciar', exact: true }).click()
  await expect(page.getByText(/Tienes 2 m/)).toBeVisible()

  await page.getByLabel('Convertir en retazo').selectOption('medium')
  await expect(page.getByText('Es un retazo mediano.')).toBeVisible()
  await page.goto('/telas')
  await page.getByLabel('Buscar en telas').fill('rayado de prueba')
  await page.getByRole('button', { name: 'Más filtros' }).click()
  await page.getByLabel('Cantidad').selectOption('scrap')
  await expect(
    page.getByRole('link', { name: /Rayado de prueba/ }),
  ).toBeVisible()
  await page.getByLabel('Cantidad').selectOption('meters')
  await expect(
    page.getByRole('link', { name: /Rayado de prueba/ }),
  ).toHaveCount(0)

  await page.getByLabel('Cantidad').selectOption('')
  await page.getByRole('link', { name: /Rayado de prueba/ }).click()
  await page.getByRole('button', { name: 'Volver a metros' }).click()
  await expect(page.getByText(/Tienes 2 m/)).toBeVisible()
})

test('the quick form saves in a row, and wishes have their own list', async ({
  page,
}) => {
  await page.goto('/telas/nueva')
  await page.getByRole('button', { name: 'Rápida' }).click()
  await page.getByLabel('Nombre').fill('Lino de la feria')
  await page.getByLabel('Largo (m)').fill('1,5')
  await page.getByLabel('Ancho (cm)').fill('150')
  await page.getByRole('button', { name: 'Guardar y cargar otra' }).click()
  await expect(page.getByText('Guardaste 1 tela')).toBeVisible()
  await expect(page.getByLabel('Nombre')).toHaveValue('')

  await page.getByLabel('Nombre').fill('Seda verde')
  await page.getByLabel(/Es un deseo/).check()
  await page.getByRole('button', { name: 'Guardar y cargar otra' }).click()
  await expect(page.getByText('Guardaste 2 telas')).toBeVisible()

  await page.goto('/telas')
  await expect(
    page.getByRole('link', { name: /Lino de la feria/ }),
  ).toBeVisible()
  await expect(page.getByRole('link', { name: /Seda verde/ })).toHaveCount(0)
  await page.getByLabel(/Lista de deseos/).check()
  await expect(page.getByText('1 deseo', { exact: true })).toBeVisible()
  await expect(
    page.getByRole('link', { name: /Lino de la feria/ }),
  ).toHaveCount(0)
  await page.getByRole('link', { name: /Seda verde/ }).click()
  await expect(page.getByText('En tu lista de deseos')).toBeVisible()

  await page.getByRole('button', { name: 'Ya la compré' }).click()
  await expect(page).toHaveURL(/\/editar$/)
  await page.getByLabel('Metros (largo)').fill('3')
  await page.getByRole('button', { name: 'Guardar cambios' }).click()
  await expect(page.getByText('En tu lista de deseos')).toHaveCount(0)
  await expect(page.getByText(/Tienes 3 m/)).toBeVisible()
})
