// With something in a list, «Agregar…» is at its top right; what it opens is
// right below and can be closed. Deletes what it makes.
import { expect, test, type Locator } from '@playwright/test'
import { openGroup } from './group.ts'
import { startEditing } from './project.ts'

// At the right end of the box, above everything already added.
async function atTopRight(box: Locator, name: string, first: Locator) {
  const button = box.getByRole('button', { name, exact: true })
  await expect(button).toHaveCount(1)
  const [b, a, f] = await Promise.all([
    button.boundingBox(),
    box.boundingBox(),
    first.boundingBox(),
  ])
  expect(a!.x + a!.width - (b!.x + b!.width), name).toBeLessThan(30)
  expect(b!.y + b!.height, name).toBeLessThanOrEqual(f!.y)
  return button
}

test('adding one more is always at the top right', async ({ page }) => {
  const project = (await (
    await page.request.post('/api/projects', {
      data: {
        title: 'Agregar arriba',
        patterns: [{ name: 'Bata' }],
        fabrics: [{ fabricId: null, wanted: 'Lino crudo' }],
        notions: [{ notionId: null, wanted: 'Botones' }],
        others: [{ name: 'Guata' }],
      },
    })
  ).json()) as { id: string }
  await page.goto(`/proyectos/${project.id}`)
  await startEditing(page)
  for (const [title, name, field] of [
    ['Patrones', 'Agregar patrón', 'Nombre o link del patrón'],
    ['Telas', 'Agregar tela', 'Buscar'],
    ['Mercería', 'Agregar mercería', 'Buscar'],
    ['Otros materiales', 'Agregar material', 'Nombre del material'],
  ]) {
    const box = page.getByRole('region', { name: title, exact: true })
    const first = box.getByRole('listitem').first()
    await (await atTopRight(box, name, first)).click()
    const input = box.getByLabel(field, { exact: true })
    await expect(input).toBeFocused()
    expect((await input.boundingBox())!.y).toBeLessThan(
      (await first.boundingBox())!.y,
    )
    await box.getByRole('button', { name: 'Cerrar', exact: true }).click()
    await expect(input).toBeHidden()
    await atTopRight(box, name, first)
  }
  // Adding closes it again.
  const others = page.getByRole('region', { name: 'Otros materiales' })
  await others.getByRole('button', { name: 'Agregar material' }).click()
  await others.getByLabel('Nombre del material').fill('Relleno')
  await others.getByLabel('Nombre del material').press('Enter')
  await expect(others.getByRole('listitem')).toHaveCount(2)
  await expect(others.getByLabel('Nombre del material')).toBeHidden()
  await page.getByRole('button', { name: 'Cancelar', exact: true }).click()
  await page.request.delete(`/api/projects/${project.id}`)

  // Rows: the new one is ready to be filled.
  await page.goto('/lanas/nueva')
  await openGroup(page, 'Cómo es')
  const fibers = page.getByRole('group', { name: 'Composición' })
  await fibers.getByRole('button', { name: 'Agregar fibra' }).click()
  const fiber = fibers.getByLabel('Fibra 1', { exact: true })
  await expect(fiber).toBeFocused()
  await (await atTopRight(fibers, 'Agregar fibra', fiber)).click()
  await expect(fibers.getByLabel('Fibra 2', { exact: true })).toBeFocused()

  await page.goto('/medidas/nueva')
  const own = page.getByRole('region', { name: 'Medidas propias' })
  await own.getByRole('button', { name: 'Agregar medida propia' }).click()
  await atTopRight(
    own,
    'Agregar medida propia',
    own.getByLabel('Nombre de la medida'),
  )
})
