// A project's patterns: link, documents and viewer. Deletes what it makes.
import { expect, test } from '@playwright/test'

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
  await page.goto('/proyectos/nuevo')
  await page.getByLabel('Título').fill('Bata de prueba')
  const patterns = page.getByRole('region', { name: 'Patrones' })
  await patterns
    .getByLabel('Nombre o link del patrón')
    .fill('https://example.com/bata-corta/')
  await patterns.getByRole('button', { name: 'Agregar patrón' }).click()
  await expect(patterns.getByLabel('Patrón', { exact: true })).toHaveValue(
    'Bata corta',
  )
  await expect(
    patterns.getByLabel('Link del patrón', { exact: true }),
  ).toHaveValue('https://example.com/bata-corta/')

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
  await expect(patterns.getByLabel('Patrón', { exact: true })).toHaveCount(2)
  await expect(
    patterns.getByRole('link', { name: 'Abrir link' }),
  ).toHaveAttribute('href', 'https://example.com/bata-corta/')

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
    patterns.getByLabel('Patrón', { exact: true }).nth(2),
  ).toHaveValue('Gorro invierno')

  // Removing one with documents asks first, and deletes the file.
  await patterns
    .getByRole('button', { name: 'Quitar el patrón Bata corta' })
    .click()
  const dialog = page.getByRole('dialog')
  await dialog.getByRole('button', { name: 'Cancelar' }).click()
  await expect(patterns.getByLabel('Patrón', { exact: true })).toHaveCount(3)
  await patterns
    .getByRole('button', { name: 'Quitar el patrón Bata corta' })
    .click()
  await dialog.getByRole('button', { name: 'Quitar' }).click()
  await expect(patterns.getByLabel('Patrón', { exact: true })).toHaveCount(2)
  await expect
    .poll(async () => (await page.request.get(src!)).status())
    .toBe(404)

  await page.reload()
  await expect(patterns.getByLabel('Patrón', { exact: true })).toHaveCount(2)
  await page.request.delete(`/api/projects/${page.url().split('/').at(-1)}`)
})
