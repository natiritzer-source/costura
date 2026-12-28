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
    'Materiales',
    'Telas',
    'Mercería',
    'Otros materiales',
    'Tareas',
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
    'Materiales',
    'Filamentos',
    'Otros materiales',
    'Tareas',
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

// Telas, Mercería, Otros materiales and the cost are one card (CO-106), and
// adding to it does not need «Editar» (CO-107).
test('materials are added while seeing the project', async ({ page }) => {
  const fabric = (await (
    await page.request.post('/api/fabrics', {
      data: { type: 'lino', color: 'sin editar', meters: 3 },
    })
  ).json()) as { id: string }
  const id = await newProject(page, 'Con materiales')
  const materials = region(page, 'Materiales')
  const cost = materials.getByRole('group', { name: 'Costo de materiales' })
  const editButton = page.getByRole('button', { name: 'Editar', exact: true })
  await expect(cost).toHaveCount(0)
  await expect(materials.getByText('Nada cargado.')).toHaveCount(0)

  await materials.getByRole('button', { name: 'Agregar tela' }).click()
  await materials.getByRole('searchbox', { name: 'Buscar' }).fill('sin editar')
  await materials.getByRole('button', { name: /Lino · sin editar/ }).click()
  await expect(
    materials.getByRole('link', { name: 'Lino · sin editar' }),
  ).toBeVisible()
  await toBuy(page, 'Mercería', 'Agregar mercería', 'Botones nácar')
  await materials.getByRole('button', { name: 'Agregar material' }).click()
  await materials.getByLabel('Nombre del material').fill('Guata')
  await materials.getByLabel('Nombre del material').press('Enter')
  await expect(materials.getByText('Guata', { exact: true })).toBeVisible()
  await expect(cost).toBeVisible()
  // Still seeing it: rows are text and cannot be removed.
  await expect(editButton).toBeEnabled()
  await expect(materials.getByRole('button', { name: /^Quitar/ })).toHaveCount(
    0,
  )

  // It is all saved.
  await page.reload()
  await expect(
    materials.getByRole('link', { name: 'Lino · sin editar' }),
  ).toBeVisible()
  await expect(
    region(page, 'Mercería').getByText('Botones nácar'),
  ).toBeVisible()
  await expect(materials.getByText('Guata', { exact: true })).toBeVisible()

  // If it cannot be saved it says so, and it is not shown as added.
  await page.route('**/api/projects/*', (route) =>
    route.request().method() === 'PUT'
      ? route.fulfill({ status: 500, json: { error: 'Sin espacio.' } })
      : route.continue(),
  )
  await materials.getByRole('button', { name: 'Agregar material' }).click()
  await materials.getByLabel('Nombre del material').fill('Relleno')
  await materials.getByLabel('Nombre del material').press('Enter')
  await expect(materials.getByText(/No se pudo guardar/)).toBeVisible()
  await expect(materials.getByText('Relleno', { exact: true })).toHaveCount(0)
  await page.unroute('**/api/projects/*')

  // Editing after adding starts from what was added, and cancelling keeps it.
  await editButton.click()
  await expect(materials.getByText('Guata', { exact: true })).toBeVisible()
  await page.getByRole('button', { name: 'Cancelar', exact: true }).click()
  await expect(materials.getByText('Guata', { exact: true })).toBeVisible()
  await page.request.delete(`/api/projects/${id}`)
  await page.request.delete(`/api/fabrics/${fabric.id}`)
  const wishes = (await (await page.request.get('/api/wishes')).json()) as
    { id: string; name: string }[] | { wishes: { id: string; name: string }[] }
  for (const w of Array.isArray(wishes) ? wishes : wishes.wishes)
    if (w.name === 'Botones nácar')
      await page.request.delete(`/api/wishes/${w.id}`)
})

// CO-108 and CO-109.
test('the journal is written while seeing the project', async ({ page }) => {
  const id = await newProject(page, 'Con diario')
  await expect(region(page, 'Compras')).toHaveCount(0)
  const journal = region(page, 'Diario')
  const entries = journal.locator('ul[aria-label="Entradas"] > li')
  const text = journal.getByLabel('Texto del diario')
  const openTab = (name: string) => page.getByRole('tab', { name }).click()
  await expect(journal).toBeHidden()
  await openTab('Diario')
  await expect(region(page, 'Materiales')).toBeHidden()
  const add = async (words: string, date?: string) => {
    await journal.getByRole('button', { name: 'Escribir' }).click()
    await text.fill(words)
    if (date) await journal.getByLabel('Fecha', { exact: true }).fill(date)
    await journal.getByRole('button', { name: 'Agregar al diario' }).click()
    await expect(text).toBeHidden()
  }
  await add('Corté la manga al revés')
  await add('Compré el hilo', '2020-01-15')
  await page.reload()
  await openTab('Diario')
  await expect(entries).toHaveCount(2)
  await expect(entries.first()).toContainText('Corté la manga al revés')
  await expect(entries.last()).toContainText('Compré el hilo')
  await expect(journal.getByRole('time').last()).toContainText(
    'miércoles 15 de enero de 2020',
  )
  // What is above the tabs stays (CO-113).
  await expect(region(page, 'General')).toBeVisible()

  // If it cannot be saved, what was written is still there; leaving asks.
  await page.route('**/api/projects/*', (route) =>
    route.request().method() === 'PUT'
      ? route.fulfill({ status: 500, json: { error: 'Sin espacio.' } })
      : route.continue(),
  )
  await journal.getByRole('button', { name: 'Escribir' }).click()
  await text.fill('Planchar cada costura')
  await journal.getByRole('button', { name: 'Agregar al diario' }).click()
  await expect(journal.getByText(/No se pudo guardar/)).toBeVisible()
  await expect(text).toHaveValue('Planchar cada costura')
  await page.unroute('**/api/projects/*')
  await page.getByRole('link', { name: 'Proyectos' }).first().click()
  const ask = page.getByRole('dialog', { name: '¿Salir sin guardar?' })
  await ask.getByRole('button', { name: 'Seguir editando' }).click()
  await expect(text).toHaveValue('Planchar cada costura')

  // The other tab and back: still there. «Guardar» keeps what both have.
  await openTab('Info del proyecto')
  await expect(journal).toBeHidden()
  await openTab('Diario')
  await expect(text).toHaveValue('Planchar cada costura')

  // Editing: what is written counts, and entries are corrected and removed.
  await startEditing(page)
  await journal
    .getByLabel('Entrada del diario')
    .first()
    .fill('Corté las dos mangas al revés')
  await journal
    .getByRole('button', { name: 'Quitar del diario: Compré el hilo' })
    .click()
  await openTab('Info del proyecto')
  await region(page, 'Link al proyecto')
    .getByLabel('Link al proyecto')
    .fill('https://ejemplo.com/bata')
  await saveProject(page)
  await expect(
    region(page, 'Link al proyecto').getByRole('link'),
  ).toHaveAttribute('href', 'https://ejemplo.com/bata')
  await openTab('Diario')
  await expect(entries).toHaveCount(2)
  await expect(journal.getByText('Planchar cada costura')).toBeVisible()
  await expect(journal.getByText('Corté las dos mangas al revés')).toBeVisible()

  // The copy starts its own diary.
  await page.getByRole('button', { name: 'Duplicar' }).click()
  await expect(page).not.toHaveURL(new RegExp(id))
  await openTab('Diario')
  await expect(journal.getByText(/^Lo que vas haciendo/)).toBeVisible()
  await expect(entries).toHaveCount(0)
  const copy = projectId(page)
  await page.request.delete(`/api/projects/${id}`)
  await page.request.delete(`/api/projects/${copy}`)
})

// CO-114.
test('the journal by month: read a day, write in it and move it', async ({
  page,
}) => {
  const res = await page.request.post('/api/projects', {
    data: {
      title: 'Con calendario',
      journal: [
        { id: 'a', date: '2026-01-31', text: 'Corté el forro' },
        { id: 'b', date: '2026-02-10', text: 'Aguja fina' },
      ],
    },
  })
  const { id } = (await res.json()) as { id: string }
  await page.goto(`/proyectos/${id}`)
  const open = async () => {
    await page.getByRole('tab', { name: 'Diario' }).click()
  }
  await open()
  const journal = region(page, 'Diario')
  const entries = journal.locator('ul[aria-label="Entradas"] > li')
  await expect(entries).toHaveCount(2)
  await journal.getByRole('button', { name: 'Ver calendario' }).click()
  // It opens on the last day written.
  await expect(
    journal.getByRole('heading', { name: 'Febrero de 2026', exact: true }),
  ).toBeVisible()
  await expect(
    journal.getByRole('button', { name: '10 de febrero de 2026, 1 entrada' }),
  ).toHaveAttribute('aria-pressed', 'true')
  await expect(entries).toHaveText([/Aguja fina/])

  await journal.getByRole('button', { name: 'Mes anterior' }).click()
  await journal.getByRole('button', { name: '20 de enero de 2026' }).click()
  await expect(journal.getByText('No escribiste nada este día.')).toBeVisible()
  await journal.getByRole('button', { name: 'Escribir' }).click()
  await expect(journal.getByLabel('Fecha', { exact: true })).toHaveValue(
    '2026-01-20',
  )
  await journal.getByLabel('Texto del diario').fill('Probé el molde')
  // Looking at another day does not move what is being written.
  await journal
    .getByRole('button', { name: '31 de enero de 2026, 1 entrada' })
    .click()
  await expect(entries).toHaveText([/Corté el forro/])
  await expect(journal.getByLabel('Fecha', { exact: true })).toHaveValue(
    '2026-01-20',
  )
  await journal.getByRole('button', { name: 'Agregar al diario' }).click()
  await expect(entries).toHaveText([/Probé el molde/])

  // The view is remembered; a day changed while editing is followed.
  await page.reload()
  await open()
  await expect(
    journal.getByRole('heading', { name: 'Febrero de 2026', exact: true }),
  ).toBeVisible()
  await startEditing(page)
  const date = journal.getByLabel('Fecha de la entrada')
  await date.fill('2026-03-05')
  await date.blur()
  await expect(
    journal.getByRole('heading', { name: 'Marzo de 2026', exact: true }),
  ).toBeVisible()
  await expect(entries).toHaveCount(1)
  await saveProject(page)
  await journal.getByRole('button', { name: 'Ver entradas' }).click()
  await expect(entries).toHaveText([
    /Aguja fina/,
    /Corté el forro/,
    /Probé el molde/,
  ])
  await page.request.delete(`/api/projects/${id}`)
})

// CO-115.
test('the diary has pictures, with or without text', async ({ page }) => {
  const id = await newProject(page, 'Con fotos')
  await page.getByRole('tab', { name: 'Diario' }).click()
  const journal = region(page, 'Diario')
  const text = journal.getByLabel('Texto del diario')
  const addButton = journal.getByRole('button', { name: 'Agregar al diario' })
  const picture = async (name: string) => ({
    name,
    mimeType: 'image/png',
    buffer: Buffer.from(
      await page.evaluate(() => {
        const canvas = document.createElement('canvas')
        canvas.width = 300
        canvas.height = 500
        canvas.getContext('2d')!.fillRect(0, 0, 300, 500)
        return canvas.toDataURL('image/png').split(',')[1]
      }),
      'base64',
    ),
  })

  // What is written while the picture uploads is kept.
  let release = () => {}
  const held = new Promise<void>((resolve) => (release = resolve))
  await page.route('**/api/files', async (route) => {
    await held
    await route.continue()
  })
  await journal.getByRole('button', { name: 'Escribir' }).click()
  await expect(addButton).toBeDisabled()
  await text.fill('Antes')
  await journal.getByLabel('Agregar foto').setInputFiles(await picture('a.png'))
  await expect(journal.getByText('Subiendo…')).toBeVisible()
  await text.fill('Antes y durante')
  await expect(addButton).toBeDisabled()
  release()
  await expect(journal.getByRole('img', { name: 'Foto 1' })).toBeVisible()
  await page.unroute('**/api/files')
  await expect(text).toHaveValue('Antes y durante')
  await addButton.click()
  await expect(text).toBeHidden()
  await expect(journal.getByText('Antes y durante')).toBeVisible()
  const saved = journal.getByRole('link', { name: 'Abrir la foto 1' })
  const file = (await saved.getAttribute('href'))!
  expect((await page.request.get(file)).status()).toBe(200)

  // Only a picture; leaving with one not added asks.
  await journal.getByRole('button', { name: 'Escribir' }).click()
  await journal.getByLabel('Agregar foto').setInputFiles(await picture('b.png'))
  await expect(
    journal.getByRole('img', { name: 'Foto 1' }).first(),
  ).toBeVisible()
  await page.getByRole('link', { name: 'Proyectos' }).first().click()
  await page
    .getByRole('dialog', { name: '¿Salir sin guardar?' })
    .getByRole('button', { name: 'Seguir editando' })
    .click()
  await addButton.click()
  await expect(saved).toHaveCount(2)

  // Taking a picture off while editing deletes its file.
  await startEditing(page)
  await journal.getByRole('button', { name: 'Quitar del diario: foto' }).click()
  await journal.getByRole('button', { name: 'Quitar la foto 1' }).click()
  await saveProject(page)
  await expect(journal.getByText('Antes y durante')).toBeVisible()
  await expect(saved).toHaveCount(0)
  expect((await page.request.get(file)).status()).toBe(404)
  await page.request.delete(`/api/projects/${id}`)
})
