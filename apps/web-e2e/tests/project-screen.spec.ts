// CO-87: one screen to create, see and edit a project. Deletes what it makes.
import { expect, test, type Page } from '@playwright/test'
import { choose } from './choose.ts'
import { saveProject, startEditing } from './project.ts'

const region = (page: Page, name: string) =>
  page.getByRole('region', { name, exact: true })
const projectId = (page: Page) =>
  page.url().split('/proyectos/')[1].split('/')[0]

// The sections are one below the other, in this order.
async function inOrder(page: Page, names: string[]) {
  const tops: number[] = []
  for (const name of names)
    tops.push((await region(page, name).boundingBox())!.y)
  expect(tops).toEqual([...tops].sort((a, b) => a - b))
}

async function toBuy(page: Page, box: string, add: string, text: string) {
  const section = region(page, box)
  await section.getByRole('button', { name: add }).click()
  await section.getByRole('searchbox', { name: 'Buscar' }).fill(text)
  await section
    .getByRole('button', { name: `Agregar «${text}» por comprar` })
    .click()
  await expect(section.getByText(text, { exact: true })).toBeVisible()
}

async function addTask(page: Page, text: string) {
  const tasks = region(page, 'Tareas')
  await tasks.getByLabel('Agregar tarea').fill(text)
  await tasks.getByRole('button', { name: 'Agregar tarea' }).click()
}

async function newProject(page: Page, title: string) {
  const p = (await (
    await page.request.post('/api/projects', { data: { title } })
  ).json()) as { id: string }
  await page.goto(`/proyectos/${p.id}`)
  return p.id
}

test.beforeEach(async ({ page }) => {
  await page.route('**/api/import/cover', (route) =>
    route.fulfill({ status: 404, json: { error: 'Sin imagen' } }),
  )
})

test('a sewing project is made in one go', async ({ page }) => {
  await page.goto('/proyectos/nuevo')
  await inOrder(page, [
    'General',
    'Organización',
    'Link al proyecto',
    'Patrones',
    'Telas',
    'Mercería',
    'Otros materiales',
    'Tareas',
    'Compras',
  ])
  await page.getByLabel('Título').fill('Bata de lino')
  await page
    .getByRole('textbox', { name: 'Link al proyecto' })
    .fill('https://example.com/patrones/bata')
  const patterns = region(page, 'Patrones')
  await patterns.getByLabel('Nombre o link del patrón').fill('Bata corta')
  await patterns.getByRole('button', { name: 'Agregar patrón' }).click()
  await toBuy(page, 'Telas', 'Agregar tela', 'Lino crudo')
  await toBuy(page, 'Mercería', 'Agregar mercería', 'Botones nácar')
  const others = region(page, 'Otros materiales')
  await others.getByLabel('Nombre del material').fill('Guata')
  await others.getByRole('button', { name: 'Agregar material' }).click()
  await addTask(page, 'Cortar')
  await saveProject(page)

  await expect(
    page.getByRole('heading', { name: 'Bata de lino' }),
  ).toBeVisible()
  // Seeing: everything is there, and nothing can be changed.
  await expect(page.getByRole('main').getByRole('textbox')).toHaveCount(0)
  await expect(
    page.getByRole('main').getByRole('button', { name: /^Quitar/ }),
  ).toHaveCount(0)
  await expect(patterns.getByText('Bata corta', { exact: true })).toBeVisible()
  await expect(region(page, 'Telas').getByText('Lino crudo')).toBeVisible()
  await expect(
    region(page, 'Mercería').getByText('Botones nácar'),
  ).toBeVisible()
  await expect(others.getByText('Guata', { exact: true })).toBeVisible()
  await expect(
    region(page, 'Tareas').getByRole('checkbox', { name: 'Cortar' }),
  ).toBeDisabled()
  await expect(
    region(page, 'Link al proyecto').getByRole('link'),
  ).toHaveAttribute('href', 'https://example.com/patrones/bata')
  await page.request.delete(`/api/projects/${projectId(page)}`)
})

test('a 3D project is made in one go', async ({ page }) => {
  await page.goto('/proyectos/nuevo')
  await page.getByLabel('Impresión 3D').check()
  await inOrder(page, [
    'General',
    'Organización',
    'Link al proyecto',
    'STL',
    'Filamentos',
    'Otros materiales',
    'Tareas',
    'Compras',
  ])
  await expect(region(page, 'Mercería')).toHaveCount(0)
  await page.getByLabel('Título').fill('Caja con tapa')
  const stl = region(page, 'STL')
  // CO-90: no model link here, the link is the project's.
  await expect(stl.getByLabel('Nombre o link del modelo')).toHaveCount(0)
  await stl.getByLabel('Subir archivo del modelo').setInputFiles({
    name: 'caja.stl',
    mimeType: 'model/stl',
    buffer: Buffer.from('solid caja\nendsolid caja\n'),
  })
  await expect(
    stl.getByRole('link', { name: 'caja.stl', exact: true }),
  ).toBeVisible()
  await stl.getByRole('button', { name: 'Agregar pieza' }).click()
  await stl.getByLabel('Nombre de la pieza').fill('Tapa')
  await stl.getByRole('button', { name: 'Agregar', exact: true }).click()
  await toBuy(page, 'Filamentos', 'Agregar filamento', 'PLA negro')
  const others = region(page, 'Otros materiales')
  await others.getByLabel('Nombre del material').fill('Imanes')
  await others.getByRole('button', { name: 'Agregar material' }).click()
  await saveProject(page)

  await expect(
    page.getByRole('heading', { name: 'Caja con tapa' }),
  ).toBeVisible()
  await expect(stl.getByText('caja', { exact: true })).toBeVisible()
  await expect(stl.getByText('Tapa', { exact: true })).toBeVisible()
  await expect(stl.getByText('Bambu Lab X1')).toBeVisible()
  // Seeing: no file to remove, no piece to mark.
  await expect(
    page.getByRole('main').getByRole('button', { name: /^Quitar/ }),
  ).toHaveCount(0)
  await expect(stl.getByRole('combobox')).toHaveCount(0)
  await expect(region(page, 'Filamentos').getByText('PLA negro')).toBeVisible()
  await expect(others.getByText('Imanes', { exact: true })).toBeVisible()
  await expect(region(page, 'Mercería')).toHaveCount(0)
  await page.request.delete(`/api/projects/${projectId(page)}`)
})

test('edit, cancel and save', async ({ page }) => {
  const doc = (await (
    await page.request.post('/api/files', {
      data: Buffer.from('%PDF-1.4\n%%EOF'),
      headers: { 'Content-Type': 'application/pdf' },
    })
  ).json()) as { id: string }
  const project = (await (
    await page.request.post('/api/projects', {
      data: {
        title: 'Bata',
        patterns: [
          { name: 'Moldes bata', files: [{ id: doc.id, name: 'Moldes.pdf' }] },
        ],
      },
    })
  ).json()) as { id: string }
  await page.goto(`/proyectos/${project.id}`)
  const patterns = region(page, 'Patrones')

  // Cancel puts back what was there: the title, and the pattern with its file.
  await startEditing(page)
  await page.getByLabel('Título').fill('Bata larga')
  await patterns
    .getByRole('button', { name: 'Quitar el patrón Moldes bata' })
    .click()
  await page.getByRole('dialog').getByRole('button', { name: 'Quitar' }).click()
  await expect(page.getByRole('dialog')).toBeHidden()
  await expect(patterns.getByText('Moldes bata', { exact: true })).toHaveCount(
    0,
  )
  await expect(page.getByText('Cambios sin guardar')).toBeVisible()
  await page.getByRole('button', { name: 'Cancelar', exact: true }).click()
  await expect(
    page.getByRole('heading', { name: 'Bata', exact: true }),
  ).toBeVisible()
  await expect(patterns.getByText('Moldes bata', { exact: true })).toBeVisible()
  await expect(
    patterns.getByRole('button', { name: 'Ver Moldes.pdf' }),
  ).toBeVisible()
  expect((await page.request.get(`/api/files/${doc.id}`)).status()).toBe(200)

  // Status and a task done are changes too: kept only after «Guardar».
  await startEditing(page)
  await choose(page.getByLabel('Estado'), 'inProgress')
  await addTask(page, 'Cortar')
  await region(page, 'Tareas').getByRole('checkbox', { name: 'Cortar' }).check()
  await saveProject(page)
  await page.reload()
  await expect(region(page, 'General').getByText('En curso')).toBeVisible()
  await expect(
    region(page, 'Tareas').getByRole('checkbox', { name: 'Cortar' }),
  ).toBeChecked()
  await page.request.delete(`/api/projects/${project.id}`)
})

test('typed but not added counts when saving an existing project', async ({
  page,
}) => {
  const id = await newProject(page, 'Short')
  await startEditing(page)
  await region(page, 'Patrones')
    .getByLabel('Nombre o link del patrón')
    .fill('Short playero')
  await region(page, 'Otros materiales')
    .getByLabel('Nombre del material')
    .fill('Guata')
  await region(page, 'Tareas').getByLabel('Agregar tarea').fill('Cortar')
  await saveProject(page)
  await expect(
    region(page, 'Otros materiales').getByText('Guata', { exact: true }),
  ).toBeVisible()
  await expect(
    region(page, 'Tareas').getByRole('checkbox', { name: 'Cortar' }),
  ).toBeVisible()
  await expect(
    region(page, 'Patrones').getByText('Short playero', { exact: true }),
  ).toBeVisible()
  await page.request.delete(`/api/projects/${id}`)
})

test('switching the kind keeps what was loaded', async ({ page }) => {
  await page.goto('/proyectos/nuevo')
  await toBuy(page, 'Telas', 'Agregar tela', 'Lino crudo')
  await page.getByLabel('Impresión 3D').check()
  await expect(region(page, 'Telas')).toHaveCount(0)
  await page.getByLabel('Costura').check()
  await expect(region(page, 'Telas').getByText('Lino crudo')).toBeVisible()
})

test('a failed save keeps the edition open', async ({ page }) => {
  const id = await newProject(page, 'Falda')
  await startEditing(page)
  await page.getByLabel('Título').fill('Falda tableada')
  await page.route(`**/api/projects/${id}`, (route) =>
    route.request().method() === 'PUT'
      ? route.fulfill({ status: 500, json: { error: 'Falla del server' } })
      : route.fallback(),
  )
  await page
    .getByRole('region', { name: 'Guardar el proyecto' })
    .getByRole('button', { name: 'Guardar' })
    .click()
  const bar = page.getByRole('region', { name: 'Guardar el proyecto' })
  await expect(bar.getByText('Falla del server')).toBeVisible()
  await expect(page.getByLabel('Título')).toHaveValue('Falda tableada')
  await page.unroute(`**/api/projects/${id}`)
  await saveProject(page)
  await expect(
    page.getByRole('heading', { name: 'Falda tableada' }),
  ).toBeVisible()
  await page.request.delete(`/api/projects/${id}`)
})

test('leaving with changes asks first', async ({ page }) => {
  const id = await newProject(page, 'Chaleco')
  await startEditing(page)
  await page.getByLabel('Título').fill('Chaleco de lana')
  // Creating a fabric would leave the changes behind: not offered.
  await region(page, 'Telas')
    .getByRole('button', { name: 'Agregar tela' })
    .click()
  await expect(
    region(page, 'Telas').getByRole('link', { name: 'Crear tela nueva' }),
  ).toHaveCount(0)

  const menu = page.getByRole('navigation', { name: 'Secciones' })
  await menu.getByRole('link', { name: 'Telas' }).click()
  const dialog = page.getByRole('dialog', { name: '¿Salir sin guardar?' })
  await dialog.getByRole('button', { name: 'Seguir editando' }).click()
  await expect(page).toHaveURL(new RegExp(`/proyectos/${id}$`))
  await expect(page.getByLabel('Título')).toHaveValue('Chaleco de lana')

  await menu.getByRole('link', { name: 'Telas' }).click()
  await dialog.getByRole('button', { name: 'Salir' }).click()
  await expect(page).toHaveURL(/\/telas$/)
  const saved = (await (
    await page.request.get(`/api/projects/${id}`)
  ).json()) as { title: string }
  expect(saved.title).toBe('Chaleco')
  await page.request.delete(`/api/projects/${id}`)
})

test('/proyectos/:id/editar opens the screen editing', async ({ page }) => {
  const id = (await (
    await page.request.post('/api/projects', { data: { title: 'Capa' } })
  ).json()) as { id: string }
  await page.goto(`/proyectos/${id.id}/editar`)
  await expect(page.getByLabel('Título')).toHaveValue('Capa')
  await page.getByRole('button', { name: 'Cancelar', exact: true }).click()
  await expect(page).toHaveURL(new RegExp(`/proyectos/${id.id}$`))
  await expect(
    page.getByRole('button', { name: 'Editar', exact: true }),
  ).toBeVisible()
  await page.request.delete(`/api/projects/${id.id}`)
})
