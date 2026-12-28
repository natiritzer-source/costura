// CO-93: the wishlist, apart from what you have. Fabrics, yarn, notions and
// filaments to buy; from Telas, from the wishlist and from a project. Deletes
// what it makes.
import { expect, test, type Page } from '@playwright/test'
import { choose } from './choose.ts'
import { saveProject, startEditing } from './project.ts'

type Wish = { id: string; name: string; kind: string; bought: boolean }
const LINK = 'https://www.telas.com/gabardina-azul'
const region = (page: Page, name: string) =>
  page.getByRole('region', { name, exact: true })

async function newProject(page: Page, title: string) {
  const p = (await (
    await page.request.post('/api/projects', { data: { title } })
  ).json()) as { id: string }
  await page.goto(`/proyectos/${p.id}`)
  return p.id
}

// «Agregar …», what is typed, «Agregar «…» por comprar».
async function toBuy(page: Page, box: string, add: string, typed: string) {
  const section = region(page, box)
  await section.getByRole('button', { name: add }).click()
  await section.getByRole('searchbox', { name: 'Buscar' }).fill(typed)
  await section
    .getByRole('button', { name: `Agregar «${typed}» por comprar` })
    .click()
}

const wishes = async (page: Page) =>
  (await (await page.request.get('/api/wishes')).json()) as Wish[]

test.beforeEach(async ({ page }) => {
  await page.route('**/api/import/cover', (route) =>
    route.fulfill({ status: 404, json: { error: 'Sin imagen' } }),
  )
  for (const w of await wishes(page))
    await page.request.delete(`/api/wishes/${w.id}`)
})

test('a wish from Telas lives in the wishlist, not in Telas', async ({
  page,
}) => {
  await page.goto('/telas')
  await page.getByRole('link', { name: 'Agregar a la wishlist' }).click()
  await expect(page).toHaveURL(/\/wishlist/)
  await expect(page.getByLabel('Tipo').first()).toContainText('Tela')
  await page.getByLabel('Nombre').fill(LINK)
  await page.getByLabel('Nombre').blur()
  await expect(page.getByLabel('Nombre')).toHaveValue('Gabardina azul')
  await expect(page.getByLabel('Link de compra')).toHaveValue(LINK)
  await page.getByLabel('Cantidad (m)').fill('3')
  await page.getByRole('button', { name: 'Agregar deseo' }).click()

  const card = page.getByRole('listitem').filter({ hasText: 'Gabardina azul' })
  await expect(card).toContainText('Tela')
  await expect(card).toContainText('3 m')
  await expect(
    card.getByRole('link', { name: 'Abrir el link de Gabardina azul' }),
  ).toHaveAttribute('href', LINK)

  await page.goto('/telas')
  await expect(page.getByText('Gabardina azul')).toHaveCount(0)
})

test('bought wishes go to «Compradas», and the kind filters', async ({
  page,
}) => {
  await page.request.post('/api/wishes', {
    data: { kind: 'yarn', name: 'Merino gris', quantity: 4 },
  })
  await page.request.post('/api/wishes', {
    data: { kind: 'filament', name: 'PLA blanco', quantity: 500 },
  })
  await page.goto('/wishlist')
  await expect(page.getByText('4 ovillos')).toBeVisible()
  await expect(page.getByText('500 g')).toBeVisible()

  await choose(page.getByLabel('Tipo'), 'filament')
  await expect(page.getByText('Merino gris')).toHaveCount(0)
  await choose(page.getByLabel('Tipo'), '')

  // Checked, it leaves the pending list.
  await page.getByRole('checkbox', { name: 'Comprada: Merino gris' }).click()
  await expect(page.getByText('Merino gris')).toHaveCount(0)
  await page.getByRole('button', { name: /^Compradas/ }).click()
  await expect(page.getByText('Merino gris')).toBeVisible()
  await expect(page.getByText('PLA blanco')).toHaveCount(0)
})

test('what a project needs to buy goes to the wishlist', async ({ page }) => {
  const id = await newProject(page, 'Pantalón')
  await startEditing(page)
  await toBuy(page, 'Telas', 'Agregar tela', LINK)
  const telas = region(page, 'Telas')
  await expect(
    telas.getByRole('link', { name: 'Gabardina azul', exact: true }),
  ).toBeVisible()
  await telas.getByLabel('Necesito (m)').fill('2,5')
  await telas.getByLabel('Necesito (m)').press('Enter')
  await expect(telas.getByText('Por comprar: 2,5 m')).toBeVisible()
  await toBuy(page, 'Mercería', 'Agregar mercería', 'Cierre invisible')
  await expect(
    region(page, 'Mercería').getByRole('link', {
      name: 'Cierre invisible',
      exact: true,
    }),
  ).toBeVisible()

  // The purchases bring it, with the shop's link.
  const purchases = region(page, 'Compras')
  await purchases.getByRole('button', { name: 'Traer lo que falta' }).click()
  await expect(
    purchases.getByRole('link', { name: 'Abrir el link de Gabardina azul' }),
  ).toHaveAttribute('href', LINK)
  await saveProject(page)

  expect((await wishes(page)).map((w) => [w.kind, w.name]).sort()).toEqual([
    ['fabric', 'Gabardina azul'],
    ['notion', 'Cierre invisible'],
  ])
  await page.goto('/wishlist')
  const card = page.getByRole('listitem').filter({ hasText: 'Gabardina azul' })
  await expect(card).toContainText('Para «Pantalón»: 2,5 m')
  await page.goto('/telas')
  await expect(page.getByText('Gabardina azul')).toHaveCount(0)

  // «La compré» in the project checks it in the wishlist.
  await page.goto(`/proyectos/${id}`)
  await startEditing(page)
  await telas.getByRole('button', { name: 'La compré' }).click()
  await expect(telas.getByText('Comprada')).toBeVisible()
  await saveProject(page)
  expect(
    (await wishes(page)).find((w) => w.name === 'Gabardina azul')?.bought,
  ).toBe(true)
  await page.request.delete(`/api/projects/${id}`)
})

test('a wish deleted from the wishlist shows as deleted in the project', async ({
  page,
}) => {
  const id = await newProject(page, 'Saco')
  await startEditing(page)
  await toBuy(page, 'Telas', 'Agregar tela', 'Paño gris')
  await saveProject(page)

  await page.goto('/wishlist')
  await page.getByRole('button', { name: 'Quitar Paño gris' }).click()
  await page.getByRole('dialog').getByRole('button', { name: 'Quitar' }).click()
  await expect(page.getByText('Paño gris')).toHaveCount(0)

  await page.goto(`/proyectos/${id}`)
  await expect(region(page, 'Telas').getByText('Deseo eliminado')).toBeVisible()
  await page.request.delete(`/api/projects/${id}`)
})
