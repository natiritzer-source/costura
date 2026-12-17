// A project's patterns: link, documents and viewer. Deletes what it makes.
import { expect, test } from '@playwright/test'
import { saveProject, startEditing } from './project.ts'

const PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAIAAAACCAIAAAD91JpzAAAAEElEQVR4nGOQj48GIgYIBQAW2gNlHAKqUwAAAABJRU5ErkJggg==',
  'base64',
)

// A one-page PDF with a line of text.
function pdf(text: string): Buffer {
  const stream = `BT /F1 24 Tf 72 720 Td (${text}) Tj ET`
  const objects = [
    '<</Type/Catalog/Pages 2 0 R>>',
    '<</Type/Pages/Kids[3 0 R]/Count 1>>',
    '<</Type/Page/Parent 2 0 R/MediaBox[0 0 612 792]/Contents 4 0 R/Resources<</Font<</F1 5 0 R>>>>>>',
    `<</Length ${stream.length}>>stream\n${stream}\nendstream`,
    '<</Type/Font/Subtype/Type1/BaseFont/Helvetica>>',
  ]
  let body = '%PDF-1.4\n'
  const offsets = objects.map((o, i) => {
    const at = body.length
    body += `${i + 1} 0 obj${o}endobj\n`
    return at
  })
  const xref = body.length
  body += `xref\n0 6\n0000000000 65535 f \n${offsets.map((o) => `${String(o).padStart(10, '0')} 00000 n \n`).join('')}trailer<</Size 6/Root 1 0 R>>\nstartxref\n${xref}\n%%EOF`
  return Buffer.from(body, 'latin1')
}

test('a new project takes the pattern link and its document, and shows it', async ({
  page,
}) => {
  await page.route('**/api/import/cover', (route) =>
    route.fulfill({ json: { imageUrl: 'https://example.com/f.png' } }),
  )
  await page.route('**/api/import/image', (route) =>
    route.fulfill({ contentType: 'image/png', body: PNG }),
  )
  await page.goto('/proyectos/nuevo')
  await page.getByLabel('Título').fill('Bata de prueba')
  const patterns = page.getByRole('region', { name: 'Patrones' })
  const rows = patterns.getByRole('button', { name: /^Quitar el patrón/ })
  await patterns
    .getByLabel('Nombre o link del patrón')
    .fill('https://example.com/bata-corta/')
  await patterns.getByRole('button', { name: 'Agregar patrón' }).click()
  await expect(patterns.getByText('Bata corta', { exact: true })).toBeVisible()
  // The picture of the page, found on its own.
  await expect(patterns.locator('img')).toHaveCount(1)

  await patterns.getByLabel('Subir documento de Bata corta').setInputFiles({
    name: 'notas.txt',
    mimeType: 'text/plain',
    buffer: Buffer.from('hola'),
  })
  await expect(
    patterns.getByText('El documento tiene que ser un PDF o una foto.'),
  ).toBeVisible()
  await patterns.getByLabel('Subir documento de Bata corta').setInputFiles({
    name: 'Moldes.pdf',
    mimeType: 'application/pdf',
    buffer: pdf('Moldes'),
  })
  await expect(
    page.getByRole('region', { name: 'Visor: Moldes.pdf' }),
  ).toBeVisible()

  // Typed but not added: it is kept anyway.
  await patterns.getByRole('button', { name: 'Agregar patrón' }).click()
  await patterns.getByLabel('Nombre o link del patrón').fill('Short')
  await page.getByRole('button', { name: 'Crear proyecto' }).click()
  await expect(
    page.getByRole('heading', { name: 'Bata de prueba' }),
  ).toBeVisible()
  await startEditing(page)
  await expect(rows).toHaveCount(2)
  await expect(
    patterns.getByRole('link', { name: 'Abrir el link de Bata corta' }),
  ).toHaveAttribute('href', 'https://example.com/bata-corta/')

  // Name, link and picture are changed with «Editar».
  await patterns.getByRole('button', { name: 'Editar el patrón Short' }).click()
  await patterns
    .getByLabel('Elegir miniatura de Short')
    .setInputFiles({ name: 'captura.png', mimeType: 'image/png', buffer: PNG })
  await page.getByRole('button', { name: 'Guardar foto' }).click()
  await expect(patterns.locator('img')).toHaveCount(2)
  const name = patterns.getByLabel('Nombre del patrón', { exact: true })
  await name.fill('Short A')
  await name.press('Enter')
  await expect(patterns.getByText('Short A', { exact: true })).toBeVisible()

  // «Ajustes» is as wide as the box and keeps its lines.
  const notes = patterns.getByLabel('Ajustes', { exact: true }).first()
  const box = (await patterns.getByRole('listitem').first().boundingBox())!
  expect(box.width - (await notes.boundingBox())!.width).toBeLessThan(30)
  await notes.fill('Alargar 3 cm\nSin bolsillos')
  await notes.blur()

  // The viewer: open, fill the window, Escape, close.
  await patterns.getByRole('button', { name: 'Ver Moldes.pdf' }).click()
  const viewer = page.getByRole('region', { name: 'Visor: Moldes.pdf' })
  const src = await viewer.locator('iframe').getAttribute('src')
  const res = await page.request.get(src!)
  expect(res.headers()['content-type']).toBe('application/pdf')
  await viewer.getByRole('button', { name: 'Pantalla completa' }).click()
  expect((await viewer.boundingBox())?.width).toBe(1280)
  expect((await viewer.boundingBox())?.height).toBe(900)
  await page.keyboard.press('Escape')
  await expect(
    viewer.getByRole('button', { name: 'Pantalla completa' }),
  ).toBeVisible()
  await viewer.getByRole('button', { name: 'Cerrar el visor' }).click()
  await expect(viewer).toBeHidden()

  // A document on its own makes a pattern with its name.
  await patterns.getByRole('button', { name: 'Agregar patrón' }).click()
  await patterns
    .getByLabel('Subir documento de un patrón nuevo')
    .setInputFiles({
      name: 'Gorro_invierno.pdf',
      mimeType: 'application/pdf',
      buffer: pdf('Gorro'),
    })
  await expect(
    page.getByRole('region', { name: 'Visor: Gorro_invierno.pdf' }),
  ).toBeVisible()
  await expect(
    patterns.getByText('Gorro invierno', { exact: true }),
  ).toBeVisible()

  // Removing one with documents asks first, and deletes the file.
  await patterns
    .getByRole('button', { name: 'Quitar el patrón Bata corta' })
    .click()
  const dialog = page.getByRole('dialog')
  await dialog.getByRole('button', { name: 'Cancelar' }).click()
  await expect(rows).toHaveCount(3)
  await patterns
    .getByRole('button', { name: 'Quitar el patrón Bata corta' })
    .click()
  await dialog.getByRole('button', { name: 'Quitar' }).click()
  await expect(rows).toHaveCount(2)
  await saveProject(page)
  await expect
    .poll(async () => (await page.request.get(src!)).status())
    .toBe(404)

  await page.reload()
  await startEditing(page)
  await expect(rows).toHaveCount(2)
  await page.request.delete(`/api/projects/${page.url().split('/').at(-1)}`)
})

test('what is to buy and other materials take a photo and the link of the shop', async ({
  page,
}) => {
  await page.route('**/api/import/cover', (route) =>
    route.fulfill({ json: { imageUrl: '' } }),
  )
  const project = (await (
    await page.request.post('/api/projects', { data: { title: 'Compras' } })
  ).json()) as { id: string }
  await page.goto(`/proyectos/${project.id}`)
  await startEditing(page)
  const photo = { name: 'foto.png', mimeType: 'image/png', buffer: PNG }

  // A link where the name goes becomes a name and a link.
  const fabrics = page.getByRole('region', { name: 'Telas' })
  await fabrics.getByRole('button', { name: 'Agregar tela' }).click()
  await fabrics
    .getByLabel('Buscar')
    .fill('https://www.example.com/forro-de-viscosa')
  await fabrics.getByRole('button', { name: /por comprar$/ }).click()
  const shop = fabrics.getByRole('link', {
    name: 'Abrir el link de Forro de viscosa',
  })
  await expect(shop).toHaveText('example.com')
  await fabrics
    .getByLabel('Subir foto de Forro de viscosa')
    .setInputFiles(photo)
  await page.getByRole('button', { name: 'Guardar foto' }).click()
  await expect(fabrics.locator('img')).toHaveCount(1)

  const others = page.getByRole('region', { name: 'Otros materiales' })
  await others.getByLabel('Nombre del material').fill('Guata')
  await others.getByRole('button', { name: 'Agregar material' }).click()
  await others.getByRole('button', { name: 'Editar Guata' }).click()
  const link = others.getByLabel('Link de la tienda')
  await link.fill('tienda.com')
  await link.press('Enter')
  await expect(others.getByText(/tiene que empezar con/)).toBeVisible()
  await link.fill('https://tienda.com/guata')
  await link.press('Enter')
  await others.getByLabel('Nombre', { exact: true }).fill('Guata fina')
  await others.getByLabel('Nombre', { exact: true }).press('Enter')
  await others.getByLabel('Subir foto de Guata fina').setInputFiles(photo)
  await page.getByRole('button', { name: 'Guardar foto' }).click()
  await expect(others.locator('img')).toHaveCount(1)

  await saveProject(page)
  await page.reload()
  await expect(fabrics.locator('img')).toHaveCount(1)
  await expect(shop).toBeVisible()
  await expect(others.locator('img')).toHaveCount(1)
  await expect(
    others.getByRole('link', { name: 'Abrir el link de Guata fina' }),
  ).toHaveAttribute('href', 'https://tienda.com/guata')
  await page.request.delete(`/api/projects/${project.id}`)
})

// CO-85, then CO-87 and CO-90: a 3D project takes its model files in STL;
// the link is the project's own.
test('a new 3D project starts with its model files', async ({ page }) => {
  await page.goto('/proyectos/nuevo')
  await page.getByLabel('Impresión 3D').check()
  const stl = page.getByRole('region', { name: 'STL' })
  await expect(stl.getByLabel('Nombre o link del modelo')).toHaveCount(0)
  await stl.getByLabel('Subir archivo del modelo').setInputFiles({
    name: 'caja-organizadora.stl',
    mimeType: 'model/stl',
    buffer: Buffer.from('solid caja\nendsolid caja\n'),
  })
  await expect(
    stl.getByText('caja-organizadora', { exact: true }),
  ).toBeVisible()
  await stl.getByLabel('Subir archivo del modelo').setInputFiles({
    name: 'tapa.3mf',
    mimeType: 'model/3mf',
    buffer: Buffer.from('PK'),
  })
  await expect(stl.getByText('tapa', { exact: true })).toBeVisible()
  await page.getByLabel('Título').fill('Caja de prueba')
  await saveProject(page)
  await expect(
    page.getByRole('heading', { name: 'Caja de prueba' }),
  ).toBeVisible()
  await expect(
    stl.getByRole('link', { name: 'caja-organizadora.stl', exact: true }),
  ).toBeVisible()
  await expect(stl.getByText('tapa', { exact: true })).toBeVisible()
  await expect(stl.getByText('Bambu Lab X1')).toBeVisible()
  await page.request.delete(`/api/projects/${page.url().split('/').at(-1)}`)
})

test('a model saved with its link keeps it', async ({ page }) => {
  const res = await page.request.post('/api/projects', {
    data: {
      title: 'Caja vieja',
      craft: 'print3d',
      models: [
        {
          name: 'Caja organizadora',
          url: 'https://makerworld.com/es/models/caja-organizadora',
          cover: null,
          files: [],
        },
      ],
    },
  })
  const project = (await res.json()) as { id: string }
  await page.route('**/api/import/cover', (route) =>
    route.fulfill({ status: 200, json: { imageUrl: '' } }),
  )
  await page.goto(`/proyectos/${project.id}`)
  const stl = page.getByRole('region', { name: 'STL' })
  await expect(
    stl.getByText('Caja organizadora', { exact: true }),
  ).toBeVisible()
  await expect(
    stl.getByRole('link', { name: 'Abrir el link de Caja organizadora' }),
  ).toBeVisible()
  await page.request.delete(`/api/projects/${project.id}`)
})
