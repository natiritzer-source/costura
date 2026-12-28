// Measurements. Makes its own data, so it does not depend on the other files.
import { expect, test } from '@playwright/test'
import { choose } from './choose.ts'

test('measurements: a person, two takes with changes, own measures, history, edit and delete', async ({
  page,
}) => {
  await page.goto('/medidas')
  await page.getByRole('link', { name: 'Agregar', exact: true }).click()
  await expect(page).toHaveURL(/\/medidas\/nueva$/)
  await page.getByRole('button', { name: 'Guardar', exact: true }).click()
  await expect(page.getByText('Escribe el nombre.')).toBeVisible()

  // Name, notes and the first take, all on one page.
  await page.getByLabel('Nombre', { exact: true }).fill('Tía Rosa')
  await expect(
    page.getByText('Por la parte más saliente del busto', { exact: false }),
  ).toBeVisible()
  await page.getByLabel('Fecha').fill('2026-01-10')
  await page.getByLabel('Busto (cm)', { exact: true }).fill('92')
  await page.getByLabel('Cintura (cm)', { exact: true }).fill('70')
  await page.getByRole('button', { name: 'Agregar medida propia' }).click()
  await page.getByLabel('Nombre de la medida').fill('Largo de falda')
  await page.getByLabel('Centímetros').fill('60')
  await page.getByRole('button', { name: 'Guardar', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Tía Rosa' })).toBeVisible()
  await expect(page.getByText('Medidas del 10 de enero de 2026')).toBeVisible()
  await expect(
    page.getByRole('region', { name: 'Torso' }).getByText('92 cm'),
  ).toBeVisible()

  // The second take starts from the first: only the waist changes.
  await page.getByRole('link', { name: 'Editar' }).click()
  await expect(page.getByLabel('Busto (cm)', { exact: true })).toHaveValue('92')
  await page.getByLabel('Fecha').fill('2026-06-10')
  await page.getByLabel('Cintura (cm)', { exact: true }).fill('72,5')
  await page.getByLabel('Cadera (cm)', { exact: true }).fill('mucho')
  await page.getByRole('button', { name: 'Guardar cambios' }).click()
  await expect(
    page.getByText('Cadera: escribe los centímetros, por ejemplo 72,5.'),
  ).toBeVisible()
  await page.getByLabel('Cadera (cm)', { exact: true }).fill('')
  await page.getByRole('button', { name: 'Guardar cambios' }).click()
  const torso = page.getByRole('region', { name: 'Torso' })
  await expect(torso.getByText('72,5 cm')).toBeVisible()
  await expect(torso.getByText('(+2,5)')).toBeVisible()
  await expect(
    page.getByRole('region', { name: 'Medidas propias' }).getByText('60 cm'),
  ).toBeVisible()

  const history = page.getByRole('region', { name: 'Historial' })
  await expect(
    history.getByText(/10 de junio de 2026 · 3 medidas/),
  ).toBeVisible()
  await history.getByText(/10 de junio de 2026/).click()
  await history
    .getByRole('button', { name: 'Borrar esta toma' })
    .first()
    .click()
  await page.getByRole('button', { name: 'Borrar', exact: true }).click()
  await expect(page.getByText('Medidas del 10 de enero de 2026')).toBeVisible()
  await expect(torso.getByText('70 cm')).toBeVisible()

  await page.getByRole('link', { name: 'Editar' }).click()
  await page.getByLabel('Nombre', { exact: true }).fill('Rosa')
  await page.getByLabel('Soy yo').check()
  await page.getByLabel('Notas').fill('Le gusta el talle alto')
  await page.getByRole('button', { name: 'Guardar cambios' }).click()
  await expect(page.getByRole('heading', { name: /Rosa/ })).toBeVisible()
  await expect(page.getByText('Yo', { exact: true })).toBeVisible()
  await expect(page.getByText('Le gusta el talle alto')).toBeVisible()
  // The measurements were not touched: no new take.
  await expect(history.locator('details')).toHaveCount(1)

  // «Para quién» in a project leads here; deleting warns about it.
  const personId = page.url().split('/').at(-1)!
  const project = (await (
    await page.request.post('/api/projects', {
      data: { title: 'Blusa para Rosa', madeFor: [personId] },
    })
  ).json()) as { id: string }
  await page.goto(`/proyectos/${project.id}`)
  await page.getByRole('link', { name: 'Rosa', exact: true }).click()
  await expect(
    page.getByRole('link', { name: 'Blusa para Rosa' }),
  ).toBeVisible()
  await page.getByRole('button', { name: 'Eliminar' }).click()
  await expect(
    page.getByText('Deja de aparecer en «Para quién» de: Blusa para Rosa.', {
      exact: false,
    }),
  ).toBeVisible()
  await page
    .getByRole('button', { name: 'Eliminar', exact: true })
    .last()
    .click()
  await expect(page).toHaveURL(/\/medidas$/)
  await expect(page.getByRole('link', { name: /Rosa/ })).toHaveCount(0)
  // Leave no project behind: projects.spec starts from none.
  await page.request.delete(`/api/projects/${project.id}`)
})

test('measurements: a person can be saved with only the name', async ({
  page,
}) => {
  await page.goto('/medidas/nueva')
  await page.getByLabel('Nombre', { exact: true }).fill('Prima Ana')
  await page.getByRole('button', { name: 'Guardar', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Prima Ana' })).toBeVisible()
  await expect(page.getByText('Sin medidas todavía')).toBeVisible()
  const personId = page.url().split('/').at(-1)!
  await page.request.delete(`/api/people/${personId}`)
})

test('a size by eye, and one recommended from the measurements', async ({
  page,
}) => {
  // Without measurements: only what you can tell by eye.
  await page.goto('/medidas/nueva')
  await page.getByLabel('Nombre', { exact: true }).fill('Talle de prueba')
  await page.getByLabel('Talle a ojo').fill('M')
  await page.getByRole('button', { name: 'Guardar', exact: true }).click()
  const size = page.getByRole('region', { name: 'Talle' })
  await expect(size.getByText('M a ojo')).toBeVisible()
  const id = page.url().split('/').at(-1)!

  // With measurements it asks for the table once, and recommends.
  await page.getByRole('link', { name: 'Editar' }).click()
  await page.getByLabel('Busto (cm)', { exact: true }).fill('92')
  await page.getByLabel('Cintura (cm)', { exact: true }).fill('84')
  await page.getByRole('button', { name: 'Guardar cambios' }).click()
  await size.getByRole('button', { name: 'Mujer' }).click()
  await expect(size.getByText('M arriba, L abajo')).toBeVisible()
  await expect(size.getByText('A ojo: M')).toBeVisible()
  await expect(size.getByText('Cintura 84 cm: L')).toBeVisible()

  // The other table, from «Editar».
  await page.getByRole('link', { name: 'Editar' }).click()
  await expect(page.getByLabel('Talle a ojo')).toHaveValue('M')
  await choose(page.getByLabel('Tabla de talles'), 'men')
  // It answers while you type.
  await expect(
    page.getByText('Talle recomendado con estas medidas: S arriba, M abajo'),
  ).toBeVisible()
  await page.getByRole('button', { name: 'Guardar cambios' }).click()
  await expect(size.getByText('S arriba, M abajo')).toBeVisible()
  await page.goto('/medidas')
  await expect(
    page
      .getByRole('link', { name: /Talle de prueba/ })
      .getByText('Talle S arriba, M abajo'),
  ).toBeVisible()

  const project = (await (
    await page.request.post('/api/projects', {
      data: { title: 'Camisa', madeFor: [id] },
    })
  ).json()) as { id: string }
  await page.goto(`/proyectos/${project.id}`)
  await expect(page.getByText('(S arriba, M abajo)')).toBeVisible()
  await page.request.delete(`/api/projects/${project.id}`)
  await page.request.delete(`/api/people/${id}`)
})
