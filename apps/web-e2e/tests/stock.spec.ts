import { expect, test } from '@playwright/test'
import { openGroup } from './group.ts'
import { choose } from './choose.ts'

// CO-41, CO-42 and CO-43: how a fabric is, its meter log and scraps, and the
// quick form. Leaves no fabrics behind for the specs after it.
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
  await choose(page.getByLabel('Tipo de tela'), 'jersey')
  await page.getByLabel('Metros (largo)').fill('2')
  await openGroup(page, 'Cómo es')
  await choose(page.getByLabel('Tejido'), 'punto')
  await choose(page.getByLabel('Estampado'), 'rayas')
  await page.getByLabel('Elasticidad (%)').fill('30')
  await choose(page.getByLabel('Caída'), 'fluid')
  await choose(page.getByLabel('Transparencia'), 'opaque')
  await page.getByRole('button', { name: 'Guardar tela' }).click()

  // The form shows the same words: wait for the fabric's own page.
  await expect(page).toHaveURL(/\/telas\/[0-9a-f-]{36}$/)
  await expect(page.getByText('Punto (jersey)')).toBeVisible()
  await expect(page.getByText('Rayas')).toBeVisible()
  await expect(page.getByText('Estira 30%')).toBeVisible()
  await expect(page.getByText('Mucha caída (fluida)')).toBeVisible()
  await expect(page.getByText('Opaca')).toBeVisible()

  await page.goto('/telas')
  await page.getByLabel('Buscar en telas').fill('rayado de prueba')
  await page.getByRole('button', { name: 'Más filtros' }).click()
  await choose(page.getByLabel('Elasticidad'), 'no')
  await expect(
    page.getByText('Ninguna tela coincide con tu búsqueda.'),
  ).toBeVisible()
  await choose(page.getByLabel('Elasticidad'), 'yes')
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
  await page.getByRole('button', { name: 'Anotar metros' }).click()
  await expect(page.getByText(/Tienes 2 m/)).toBeVisible()

  await page.getByRole('textbox', { name: 'Metros', exact: true }).fill('1,5')
  await page.getByLabel('Nota (opcional)').fill('Saldo de la feria')
  await page.getByRole('button', { name: 'Anotar', exact: true }).click()
  await expect(page.getByText(/Tienes 3,5 m/)).toBeVisible()

  await choose(page.getByLabel('Qué pasó'), 'used')
  await page.getByRole('textbox', { name: 'Metros', exact: true }).fill('0,5')
  await page.getByRole('button', { name: 'Anotar', exact: true }).click()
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

  await choose(page.getByLabel('Convertir en retazo'), 'medium')
  await expect(page.getByText('Es un retazo mediano.')).toBeVisible()
  await page.goto('/telas')
  await page.getByLabel('Buscar en telas').fill('rayado de prueba')
  await page.getByRole('button', { name: 'Más filtros' }).click()
  await choose(page.getByLabel('Cantidad'), 'scrap')
  await expect(
    page.getByRole('link', { name: /Rayado de prueba/ }),
  ).toBeVisible()
  await choose(page.getByLabel('Cantidad'), 'meters')
  await expect(
    page.getByRole('link', { name: /Rayado de prueba/ }),
  ).toHaveCount(0)

  await choose(page.getByLabel('Cantidad'), '')
  await page.getByRole('link', { name: /Rayado de prueba/ }).click()
  await page.getByRole('button', { name: 'Anotar metros' }).click()
  await page.getByRole('button', { name: 'Volver a metros' }).click()
  await expect(page.getByText(/Tienes 2 m/)).toBeVisible()
})

test('the quick form saves in a row', async ({ page }) => {
  await page.goto('/telas/nueva')
  await page.getByRole('button', { name: 'Rápida' }).click()
  await page.getByLabel('Nombre').fill('Lino de la feria')
  await page.getByLabel('Largo (m)').fill('1,5')
  await page.getByLabel('Ancho (cm)').fill('150')
  await page.getByRole('button', { name: 'Guardar y cargar otra' }).click()
  await expect(page.getByText('Guardaste 1 tela')).toBeVisible()
  await expect(page.getByLabel('Nombre')).toHaveValue('')

  await page.getByLabel('Nombre').fill('Seda verde')
  await page.getByRole('button', { name: 'Guardar y cargar otra' }).click()
  await expect(page.getByText('Guardaste 2 telas')).toBeVisible()
  // What you want to buy is in the wishlist now (CO-93), not here.
  await expect(page.getByLabel(/Es un deseo/)).toHaveCount(0)

  await page.goto('/telas')
  await expect(
    page.getByRole('link', { name: /Lino de la feria/ }),
  ).toBeVisible()
  await expect(page.getByRole('link', { name: /Seda verde/ })).toBeVisible()
  await expect(page.getByLabel(/Lista de deseos/)).toHaveCount(0)
})
