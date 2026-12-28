// Cropping a cover: what is in the frame is what is saved, and the whole photo
// can come back. Deletes what it makes.
import { expect, test, type Page } from '@playwright/test'
import { choose } from './choose.ts'

// Red on the left, blue on the right, between white bars.
const photo = async (page: Page) =>
  Buffer.from(
    await page.evaluate(() => {
      const canvas = document.createElement('canvas')
      canvas.width = 800
      canvas.height = 600
      const ctx = canvas.getContext('2d')!
      ctx.fillStyle = 'white'
      ctx.fillRect(0, 0, 800, 600)
      ctx.fillStyle = 'red'
      ctx.fillRect(0, 100, 400, 400)
      ctx.fillStyle = 'blue'
      ctx.fillRect(400, 100, 400, 400)
      return canvas.toDataURL('image/png').split(',')[1]
    }),
    'base64',
  )

// Colours at the top left, the bottom right and the bottom left corners.
const corners = (page: Page, src: string) =>
  page.evaluate(async (url) => {
    const img = new Image()
    img.src = url
    await img.decode()
    const canvas = document.createElement('canvas')
    canvas.width = img.naturalWidth
    canvas.height = img.naturalHeight
    const ctx = canvas.getContext('2d')!
    ctx.drawImage(img, 0, 0)
    const [w, h] = [canvas.width - 6, canvas.height - 6]
    return [
      [5, 5],
      [w, h],
      [5, h],
    ].map(([x, y]) => {
      const [r, g, b] = ctx.getImageData(x, y, 1, 1).data
      return g > 150 ? 'white' : r > b ? 'red' : 'blue'
    })
  }, src)

test('a cover is zoomed, turned, and put back', async ({ page }) => {
  await page.goto('/telas/nueva')
  await page.getByLabel('Nombre').fill('Con bordes')
  await choose(page.getByLabel('Tipo de tela'), 'viscosa')
  await page.locator('input[type=file]').setInputFiles({
    name: 'tela.png',
    mimeType: 'image/png',
    buffer: await photo(page),
  })
  const cover = page.getByRole('img', { name: 'Foto de portada' })
  await expect(cover).toBeVisible()
  const src = async () => (await cover.getAttribute('src'))!
  const first = await src()
  expect(await corners(page, first)).toEqual(['white', 'white', 'white'])

  // Cancelling changes nothing.
  const adjust = page.getByRole('button', { name: 'Ajustar la foto 1' })
  const editor = page.getByRole('dialog', { name: 'Ajustar foto' })
  await adjust.click()
  await editor.getByLabel('Acercar').fill('2')
  await editor.getByRole('button', { name: 'Cancelar' }).click()
  await expect(editor).toBeHidden()
  expect(await src()).toBe(first)

  // Zoomed, the white bars are out.
  await adjust.click()
  await editor.getByLabel('Acercar').fill('1.6')
  await editor.getByRole('button', { name: 'Guardar foto' }).click()
  await expect(editor).toBeHidden()
  expect(await corners(page, await src())).toEqual(['red', 'blue', 'red'])

  // Turned to the right: red, at the left, goes to the top.
  await adjust.click()
  await editor.getByRole('button', { name: 'Girar a la derecha' }).click()
  await editor.getByLabel('Acercar').fill('2')
  await editor.getByRole('button', { name: 'Guardar foto' }).click()
  await expect(editor).toBeHidden()
  expect(await corners(page, await src())).toEqual(['red', 'blue', 'blue'])

  // Dragged to the right as far as it goes: only the red half is left.
  await adjust.click()
  await editor.getByLabel('Acercar').fill('2')
  const frame = (await editor
    .getByRole('group', { name: 'Mover la foto' })
    .boundingBox())!
  const y = frame.y + frame.height / 2
  await page.mouse.move(frame.x + 10, y)
  await page.mouse.down()
  await page.mouse.move(frame.x + frame.width - 10, y, { steps: 4 })
  await page.mouse.up()
  await editor.getByRole('button', { name: 'Guardar foto' }).click()
  await expect(editor).toBeHidden()
  expect(await corners(page, await src())).toEqual(['red', 'red', 'red'])

  await page.getByRole('button', { name: 'Guardar tela' }).click()
  await page.getByRole('link', { name: 'Editar' }).click()
  await adjust.click()
  await editor.getByRole('button', { name: 'Volver a la original' }).click()
  await expect(editor).toBeHidden()
  expect(await corners(page, await src())).toEqual(['white', 'white', 'white'])
  await page.getByRole('button', { name: 'Guardar cambios' }).click()
  await expect(page).toHaveURL(/\/telas\/[^/]+$/)
  const id = page.url().split('/').at(-1)
  await page.request.delete(`/api/fabrics/${id}`)
})

// The photo once covered the whole screen, over the project itself (CO-105).
test('a project with a photo opens the project, not the photo', async ({
  page,
}) => {
  await page.goto('/proyectos/nuevo')
  await page.getByLabel('Título').fill('Con foto')
  const general = page.getByRole('region', { name: 'General' })
  await general.locator('input[type=file]').setInputFiles({
    name: 'proyecto.png',
    mimeType: 'image/png',
    buffer: await photo(page),
  })
  await expect(
    general.getByRole('img', { name: 'Foto de portada' }),
  ).toBeVisible()
  await page.getByRole('button', { name: 'Crear proyecto' }).click()
  await expect(page).toHaveURL(/\/proyectos\/[0-9a-f-]{36}$/)
  const id = page.url().split('/').pop()

  await page.goto('/proyectos')
  await page.getByRole('link', { name: /Con foto/ }).click()
  await expect(page.getByRole('heading', { name: 'Con foto' })).toBeVisible()
  const picture = general.getByRole('img', { name: 'Con foto' })
  await expect(picture).toBeVisible()
  const [inside, box] = [
    (await picture.boundingBox())!,
    (await general.boundingBox())!,
  ]
  expect(inside.y).toBeGreaterThan(box.y)
  expect(inside.y + inside.height).toBeLessThan(box.y + box.height)
  expect(inside.width).toBeLessThan(box.width)
  await page.request.delete(`/api/projects/${id}`)
})
