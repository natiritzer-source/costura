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
  await page.getByLabel('Metros usados').fill('1,2')
  await page.getByLabel('Metros usados').press('Enter')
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
  await page.getByRole('button', { name: 'Quitar la tela eliminada' }).click()
  await expect(page.getByText('Tela eliminada')).toHaveCount(0)
})
