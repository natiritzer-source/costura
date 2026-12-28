// CO-33, CO-44 and CO-37: tasks and purchases, collections and the shopping list.
// Makes its own data and removes it, so it does not depend on the other files.
import { expect, test, type APIRequestContext } from '@playwright/test'
import { choose } from './choose.ts'
import { saveProject, startEditing } from './project.ts'

async function clear(request: APIRequestContext, path: string) {
  const res = await request.get(path)
  if (!res.ok()) return
  const items = (await res.json()) as { id: string }[]
  for (const i of items) await request.delete(`${path}/${i.id}`)
}

test.afterAll(async ({ request }) => {
  for (const path of [
    '/api/projects',
    '/api/fabrics',
    '/api/task-templates',
    '/api/collections',
    '/api/loose',
  ])
    await clear(request, path)
})

test('a project has tasks, reusable tasks and purchases', async ({ page }) => {
  await page.request.post('/api/fabrics', {
    data: { type: 'lino', color: 'para comprar', meters: 1 },
  })
  const project = (await (
    await page.request.post('/api/projects', {
      data: { title: 'Vestido azul' },
    })
  ).json()) as { id: string }
  await page.goto(`/proyectos/${project.id}`)
  await startEditing(page)

  const tasks = page.getByRole('region', { name: 'Tareas' })
  for (const text of ['Prelavar la tela', 'Cortar', 'Coser']) {
    await tasks.getByLabel('Agregar tarea').fill(text)
    await tasks.getByRole('button', { name: 'Agregar tarea' }).click()
    await expect(tasks.getByRole('checkbox', { name: text })).toBeVisible()
  }
  await tasks.getByRole('checkbox', { name: 'Prelavar la tela' }).check()
  await expect(tasks.getByText('1 de 3 hechas')).toBeVisible()

  await tasks
    .getByRole('button', { name: 'Guardar como preestablecidas' })
    .click()
  await tasks.getByLabel('Nombre de las tareas preestablecidas').fill('Vestido')
  await tasks.getByRole('button', { name: 'Guardar', exact: true }).click()
  await expect(tasks.getByRole('status')).toContainText('Guardaste «Vestido»')

  // A fabric that is not enough, and one to buy: «Traer lo que falta».
  await page.getByRole('button', { name: 'Agregar tela' }).click()
  await page.getByRole('searchbox', { name: 'Buscar' }).fill('para comprar')
  await page.getByRole('button', { name: /Lino · para comprar/ }).click()
  await page.getByLabel('Necesito (m)').fill('2,5')
  await page.getByLabel('Necesito (m)').press('Enter')

  const purchases = page.getByRole('region', { name: 'Compras' })
  await expect(purchases.getByText(/te falta 1 cosa/)).toBeVisible()
  await purchases.getByRole('button', { name: 'Traer lo que falta' }).click()
  await expect(
    purchases.getByRole('checkbox', { name: 'Lino · para comprar: comprado' }),
  ).toBeVisible()
  await expect(purchases.getByLabel('Metros')).toHaveValue('1,5')
  await expect(purchases.getByText(/te falta/)).toHaveCount(0)

  await purchases.getByLabel('Agregar compra').fill('Cierre invisible')
  await purchases.getByRole('button', { name: 'Agregar compra' }).click()
  const price = purchases.getByLabel('Precio').last()
  await price.fill('2500')
  await price.press('Enter')
  await expect(purchases.getByText('2 por comprar · $ 2500')).toBeVisible()
  await purchases
    .getByRole('checkbox', { name: 'Cierre invisible: comprado' })
    .check()
  await expect(purchases.getByText('1 por comprar')).toBeVisible()

  // The tasks are kept after reloading, and the template fills a new project.
  await saveProject(page)
  await page.reload()
  await expect(
    page.getByRole('checkbox', { name: 'Prelavar la tela' }),
  ).toBeChecked()
  const other = (await (
    await page.request.post('/api/projects', { data: { title: 'Falda' } })
  ).json()) as { id: string }
  await page.goto(`/proyectos/${other.id}`)
  await startEditing(page)
  await choose(
    page
      .getByRole('region', { name: 'Tareas' })
      .getByLabel('Usar tareas preestablecidas'),
    { label: 'Vestido (3)' },
  )
  await expect(page.getByRole('checkbox', { name: 'Coser' })).toBeVisible()
  await expect(page.getByRole('checkbox', { name: 'Coser' })).not.toBeChecked()
  await saveProject(page)

  await page.goto('/ajustes')
  await expect(page.getByLabel(/3 tareas: Prelavar la tela/)).toHaveValue(
    'Vestido',
  )
})

test('collections: create, order, hide, move a project and delete', async ({
  page,
}) => {
  const shirt = (await (
    await page.request.post('/api/projects', {
      data: { title: 'Camisa verano' },
    })
  ).json()) as { id: string }
  await page.goto('/proyectos')
  const bar = page.getByRole('group', { name: 'Colecciones' })
  await bar
    .getByRole('button', { name: /Crear colecciones|Colecciones/ })
    .click()
  const admin = page.getByRole('region', { name: 'Administrar colecciones' })
  for (const name of ['Verano', 'Invierno']) {
    await admin.getByLabel('Nueva colección').fill(name)
    await admin.getByRole('button', { name: 'Nueva colección' }).click()
    await expect(
      bar.getByRole('button', { name: new RegExp(name) }),
    ).toBeVisible()
  }
  await admin.getByRole('button', { name: 'Subir Invierno' }).click()
  await expect(admin.getByLabel('Colección 1')).toHaveValue('Invierno')
  await admin.getByLabel('Colección 2').fill('Verano 2027')
  await admin.getByLabel('Colección 2').press('Enter')
  await expect(bar.getByRole('button', { name: /Verano 2027/ })).toBeVisible()
  await admin.getByRole('button', { name: 'Listo' }).click()

  // Move the shirt into «Verano 2027» from its page.
  await page.goto(`/proyectos/${shirt.id}`)
  await startEditing(page)
  await choose(page.getByLabel('Colección'), { label: 'Verano 2027' })
  await saveProject(page)
  await expect(page.getByText('Verano 2027')).toBeVisible()
  await page.goto('/proyectos')
  await bar.getByRole('button', { name: /Verano 2027/ }).click()
  await expect(page.getByRole('link', { name: /Camisa verano/ })).toBeVisible()
  await bar.getByRole('button', { name: /Invierno/ }).click()
  await expect(page.getByRole('link', { name: /Camisa verano/ })).toHaveCount(0)

  // Hidden: out of «Todas», back with «Ver ocultas».
  await bar.getByRole('button', { name: 'Todas' }).click()
  await bar.getByRole('button', { name: 'Colecciones' }).click()
  await admin.getByRole('button', { name: 'Ocultar Verano 2027' }).click()
  await expect(page.getByRole('link', { name: /Camisa verano/ })).toHaveCount(0)
  await bar.getByRole('button', { name: /Ver ocultas/ }).click()
  await bar.getByRole('button', { name: /Verano 2027/ }).click()
  await expect(page.getByRole('link', { name: /Camisa verano/ })).toBeVisible()

  await admin.getByRole('button', { name: 'Borrar Verano 2027' }).click()
  await page.getByRole('button', { name: 'Borrar colección' }).click()
  await expect(bar.getByRole('button', { name: /Verano 2027/ })).toHaveCount(0)
  await bar.getByRole('button', { name: /Sin colección/ }).click()
  await expect(page.getByRole('link', { name: /Camisa verano/ })).toBeVisible()
})

test('Tareas y compras: every list together, loose ones, and into the stash', async ({
  page,
}) => {
  const wanted = (await (
    await page.request.post('/api/fabrics', {
      data: { type: 'lino', color: 'para sumar', meters: 1 },
    })
  ).json()) as { id: string }
  const id = () => crypto.randomUUID()
  await page.request.post('/api/projects', {
    data: {
      title: 'Blusa en curso',
      status: 'inProgress',
      tasks: [{ id: id(), text: 'Hilvanar', done: false }],
      purchases: [
        {
          id: id(),
          text: 'Más lino',
          kind: 'fabric',
          itemId: wanted.id,
          meters: 2,
          done: false,
        },
        {
          id: id(),
          text: 'Gasa nueva',
          kind: 'fabric',
          meters: 1.5,
          price: 3000,
          done: false,
        },
      ],
    },
  })

  await page.goto('/tareas')
  // Other tests leave purchases: count from what there is.
  const summary = page.getByText(/^\d+ por comprar/)
  await expect(summary).toContainText('$')
  const before = Number((await summary.textContent())?.split(' ')[0])
  const blouse = page.getByRole('article', { name: 'Blusa en curso' })
  await expect(
    page.getByRole('heading', { name: 'En curso', exact: true, level: 2 }),
  ).toBeVisible()
  await expect(blouse.getByRole('checkbox', { name: 'Hilvanar' })).toBeVisible()

  // Only purchases; then a loose one.
  await page
    .getByRole('group', { name: 'Qué ver' })
    .getByRole('button', { name: 'Compras' })
    .click()
  await expect(blouse.getByRole('checkbox', { name: 'Hilvanar' })).toHaveCount(
    0,
  )
  await page.getByLabel('Agregar compra suelta').fill('Agujas para jersey')
  await page.getByRole('button', { name: 'Agregar compra suelta' }).click()
  await expect(
    page.getByRole('checkbox', { name: 'Agujas para jersey: comprado' }),
  ).toBeVisible()
  await expect(summary).toHaveText(new RegExp(`^${before + 1} por comprar`))

  // More of a fabric you have: its meters go to its log.
  await blouse
    .getByRole('listitem')
    .filter({ hasText: 'Más lino' })
    .getByRole('button', { name: 'Pasar al inventario' })
    .click()
  await expect(page.getByRole('status')).toContainText('Se sumaron los metros')
  await expect(
    blouse.getByRole('checkbox', { name: 'Más lino: comprado' }),
  ).toBeChecked()
  const fabric = (await (
    await page.request.get(`/api/fabrics/${wanted.id}`)
  ).json()) as { log: { meters: number }[] }
  expect(fabric.log.map((e) => e.meters)).toEqual([2])

  // A new fabric: made with the quick form, with its price.
  await blouse
    .getByRole('listitem')
    .filter({ hasText: 'Gasa nueva' })
    .getByRole('button', { name: 'Pasar al inventario' })
    .click()
  await expect(page.getByRole('status')).toContainText('está en tus telas')
  const fabrics = (await (await page.request.get('/api/fabrics')).json()) as {
    name: string
    meters: number
    price: number
  }[]
  const gauze = fabrics.find((f) => f.name === 'Gasa nueva')
  expect([gauze?.meters, gauze?.price]).toEqual([1.5, 3000])

  await page.getByLabel('Ocultar lo hecho').check()
  await expect(
    page.getByRole('article', { name: 'Blusa en curso' }),
  ).toHaveCount(0)
  await page.getByLabel('Ocultar lo hecho').uncheck()

  // By collection: everything is «Sin colección».
  await choose(page.getByLabel('Agrupar'), 'collection')
  await expect(
    page.getByRole('heading', { name: 'Sin colección', exact: true, level: 2 }),
  ).toBeVisible()

  // Comfortable on a phone: nothing wider than the screen.
  await page.setViewportSize({ width: 375, height: 800 })
  const wide = await page.evaluate(
    () => document.documentElement.scrollWidth > window.innerWidth,
  )
  expect(wide).toBe(false)
})
