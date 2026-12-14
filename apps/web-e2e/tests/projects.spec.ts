// Runs last (files run in name order). Makes its own fabric so it does not
// depend on what the other files leave behind.
import { expect, test } from '@playwright/test'

test('projects: create, use a fabric, what is left, filters and a deleted fabric', async ({
  page,
}) => {
  const fabric = (await (
    await page.request.post('/api/fabrics', {
      data: { type: 'lino', color: 'verde proyecto', meters: 3 },
    })
  ).json()) as { id: string }

  await page.goto('/proyectos')
  await expect(page.getByText('Todavía no tienes proyectos.')).toBeVisible()
  await page.getByRole('link', { name: 'Nuevo proyecto' }).click()
  await page.getByLabel('Título').fill('Camisa de prueba')
  await page.getByLabel('Nombre de la persona').fill('Abuela')
  await page.getByRole('button', { name: 'Agregar persona' }).click()
  await expect(page.getByRole('checkbox', { name: 'Abuela' })).toBeChecked()
  await page.getByRole('button', { name: 'Crear proyecto' }).click()

  await expect(
    page.getByRole('heading', { name: 'Camisa de prueba' }),
  ).toBeVisible()
  await expect(page.getByText('Abuela')).toBeVisible()
  await page.getByRole('button', { name: 'Agregar tela' }).click()
  await page.getByRole('searchbox', { name: 'Buscar' }).fill('verde proyecto')
  await page.getByRole('button', { name: /Lino · verde proyecto/ }).click()
  await expect(
    page.getByRole('link', { name: 'Lino · verde proyecto' }),
  ).toBeVisible()
  const saved = page.waitForResponse(
    (r) => r.url().includes('/api/projects/') && r.request().method() === 'PUT',
  )
  await page.getByLabel('Usé (m)').fill('1,2')
  await page.getByLabel('Usé (m)').press('Enter')
  await saved
  await page.getByLabel('Estado').selectOption('paused')
  await expect(page.getByLabel('Estado')).toHaveValue('paused')

  await page.goto(`/telas/${fabric.id}`)
  await expect(page.getByText('Quedan 1,8 de 3 m')).toBeVisible()
  await expect(
    page.getByRole('link', { name: 'Camisa de prueba' }),
  ).toBeVisible()

  // A second project uses 1 m more.
  await page.request.post('/api/projects', {
    data: {
      title: 'Falda',
      status: 'inProgress',
      fabrics: [{ fabricId: fabric.id, usedMeters: 1 }],
    },
  })
  await page.reload()
  await expect(page.getByText('Quedan 0,8 de 3 m')).toBeVisible()

  await page.goto('/proyectos')
  await expect(page.getByText('2 proyectos')).toBeVisible()
  await page.getByLabel('Estado').selectOption('paused')
  await expect(
    page.getByRole('link', { name: /Camisa de prueba/ }),
  ).toBeVisible()
  await expect(page.getByRole('link', { name: /Falda/ })).toHaveCount(0)
  await page.getByLabel('Estado').selectOption('')
  await page.getByLabel('Para quién').selectOption({ label: 'Para Abuela' })
  await expect(page.getByText('1 de 2 proyectos')).toBeVisible()

  await page.goto('/')
  await expect(
    page.getByRole('link', { name: /^1\s*proyecto en curso$/ }),
  ).toBeVisible()

  await page.request.delete(`/api/fabrics/${fabric.id}`)
  await page.goto('/proyectos')
  await page.getByRole('link', { name: /Camisa de prueba/ }).click()
  await expect(page.getByText('Tela eliminada')).toBeVisible()
  await page.getByRole('button', { name: 'Quitar Tela eliminada' }).click()
  await expect(page.getByText('Tela eliminada')).toHaveCount(0)
})

test('project materials: needed, missing, to buy and link, create from the project, others and cost', async ({
  page,
}) => {
  const post = async (url: string, data: unknown) =>
    (await (await page.request.post(url, { data })).json()) as { id: string }
  const lino = await post('/api/fabrics', {
    type: 'lino',
    color: 'materiales',
    meters: 2,
    widthCm: 150,
    price: 20000,
  })
  await post('/api/fabrics', { type: 'forro', color: 'gris' })
  const project = await post('/api/projects', {
    title: 'Chaqueta',
    status: 'ready',
  })

  await page.goto(`/proyectos/${project.id}`)
  const telas = page.getByRole('region', { name: 'Telas' })
  await telas.getByRole('button', { name: 'Agregar tela' }).click()
  await telas.getByRole('searchbox', { name: 'Buscar' }).fill('materiales')
  await expect(telas.getByText('150 cm de ancho · quedan 2 m')).toBeVisible()
  await telas.getByRole('button', { name: /Lino · materiales/ }).click()
  await telas.getByLabel('Necesito (m)').fill('2,5')
  await telas.getByLabel('Necesito (m)').press('Enter')
  await expect(telas.getByText('Te faltan 0,5 m')).toBeVisible()
  await telas.getByLabel('Usé (m)').fill('1')
  await telas.getByLabel('Usé (m)').press('Enter')
  await expect(telas.getByText('Te faltan 0,5 m')).toBeVisible()
  await telas.getByLabel('Necesito (m)').fill('2')
  await telas.getByLabel('Necesito (m)').press('Enter')
  await expect(telas.getByText('Te alcanza')).toBeVisible()
  const cost = page.getByRole('region', { name: 'Costo de materiales' })
  await expect(cost.getByText('$ 10.000')).toBeVisible()

  // Something you still have to buy, linked once you have it.
  await telas.getByRole('button', { name: 'Agregar tela' }).click()
  await telas
    .getByRole('searchbox', { name: 'Buscar' })
    .fill('Forro de viscosa')
  await telas
    .getByRole('button', { name: 'Agregar «Forro de viscosa» por comprar' })
    .click()
  await expect(telas.getByText('Forro de viscosa')).toBeVisible()
  await expect(telas.getByText('Por comprar')).toBeVisible()
  await telas.getByRole('button', { name: 'Vincular a una tela tuya' }).click()
  await telas.getByRole('button', { name: /Forro · gris/ }).click()
  await expect(telas.getByRole('link', { name: 'Forro · gris' })).toBeVisible()
  await expect(telas.getByText('Por comprar')).toHaveCount(0)

  // A new fabric created from the project comes back added.
  await telas.getByRole('button', { name: 'Agregar tela' }).click()
  await telas.getByRole('link', { name: 'Crear tela nueva' }).click()
  await page.getByLabel('Tipo de tela').selectOption('entretela')
  await page.getByLabel('Color', { exact: true }).fill('blanca')
  await page.getByRole('button', { name: 'Guardar tela' }).click()
  await expect(page).toHaveURL(new RegExp(`/proyectos/${project.id}$`))
  await expect(
    telas.getByRole('link', { name: 'Entretela · blanca' }),
  ).toBeVisible()

  const otros = page.getByRole('region', { name: 'Otros materiales' })
  await otros.getByLabel('Nombre del material').fill('Guata')
  await otros.getByRole('button', { name: 'Agregar material' }).click()
  await otros.getByLabel('Precio').fill('3.500')
  await otros.getByLabel('Precio').press('Enter')
  await expect(cost.getByText('$ 13.500')).toBeVisible()

  // Options while it is an idea; once decided, the rest can go.
  const idea = await post('/api/projects', {
    title: 'Vestido',
    status: 'idea',
    fabrics: [{ fabricId: lino.id, option: true }],
  })
  await page.goto(`/proyectos/${idea.id}`)
  await expect(telas.getByText('Opción', { exact: true })).toBeVisible()
  // Everything about a fabric is on one line.
  const row = (await telas.getByRole('listitem').boundingBox())!
  expect(row.height).toBeLessThan(100)
  await expect(telas.getByRole('checkbox', { name: 'Opción' })).toBeChecked()
  await expect(page.getByText(/opción sin elegir/)).toHaveCount(0)
  await page.getByLabel('Estado').selectOption('ready')
  await expect(
    page.getByText('Queda 1 opción sin elegir.', { exact: false }),
  ).toBeVisible()
  await page.getByRole('button', { name: 'Quitar las opciones' }).click()
  await expect(
    telas.getByRole('link', { name: 'Lino · materiales' }),
  ).toHaveCount(0)
})
