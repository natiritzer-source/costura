import { expect, test } from '@playwright/test'
import { openGroup } from './group.ts'
import { choose } from './choose.ts'

// A tiny real PNG (2×2, teal), so the browser can read and resize it.
const PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAIAAAACCAIAAAD91JpzAAAAEElEQVR4nGOQj48GIgYIBQAW2gNlHAKqUwAAAABJRU5ErkJggg==',
  'base64',
)

test('add, edit and delete a fabric', async ({ page }) => {
  await page.goto('/telas')
  await expect(page.getByText('Todavía no has cargado telas.')).toBeVisible()

  await page.getByRole('link', { name: 'Agregar tela', exact: true }).click()
  await choose(page.getByLabel('Tipo de tela'), 'lino')
  await openGroup(page, 'Cómo es')
  await page.getByRole('button', { name: 'Agregar fibra' }).click()
  await choose(page.getByLabel('Fibra 1', { exact: true }), 'lino')
  await page.getByLabel('% de la fibra 1').fill('100')
  await page.getByLabel('Color', { exact: true }).fill('azul marino')
  await page.getByLabel('Metros (largo)').fill('2,5')
  await page.getByLabel('Ancho (cm)').fill('140')
  // Suggestions follow the type and composition.
  await openGroup(page, 'Cuidado y costura')
  await expect(page.getByLabel(/^Facilidad/)).toContainText('Media')
  await expect(page.getByLabel('Lavado y cuidado')).toHaveValue(/30 °C/)
  await expect(page.getByText('Camisa · Pantalón ancho')).toBeVisible()
  await page.getByRole('button', { name: 'Guardar tela' }).click()

  await expect(
    page.getByRole('heading', { name: 'Lino · azul marino' }),
  ).toBeVisible()
  await expect(page.getByText('2,5 m × 140 cm')).toBeVisible()
  await expect(page.getByText('sugerido').first()).toBeVisible()

  await page
    .getByRole('navigation', { name: 'Secciones' })
    .getByRole('link', { name: 'Telas' })
    .click()
  await page.getByLabel('Buscar en telas').fill('azul')
  await expect(
    page.getByRole('link', { name: /Lino · azul marino/ }),
  ).toBeVisible()
  await page.getByLabel('Buscar en telas').fill('rojo')
  await expect(
    page.getByText('Ninguna tela coincide con tu búsqueda.'),
  ).toBeVisible()
  await page.getByRole('button', { name: 'Limpiar filtros' }).click()
  await page.getByRole('link', { name: /Lino · azul marino/ }).click()

  await page.getByRole('link', { name: 'Editar' }).click()
  await page.getByLabel('Color', { exact: true }).fill('verde')
  await openGroup(page, 'Cuidado y costura')
  await choose(page.getByLabel(/^Facilidad/), 'easy')
  await page.getByRole('button', { name: 'Guardar cambios' }).click()
  await expect(
    page.getByRole('heading', { name: 'Lino · verde' }),
  ).toBeVisible()
  await expect(page.getByText('tuyo')).toBeVisible()

  await page.getByRole('button', { name: 'Eliminar', exact: true }).click()
  const dialog = page.getByRole('dialog', { name: '¿Eliminar Lino · verde?' })
  // The safe answer has the focus; Escape closes and gives the focus back.
  const cancel = dialog.getByRole('button', { name: 'Cancelar' })
  await expect(cancel).toBeFocused()
  await page.keyboard.press('Escape')
  await expect(dialog).toBeHidden()
  const remove = page.getByRole('button', { name: /^Eliminar/ })
  await expect(remove).toBeFocused()
  await remove.click()
  // While it deletes, Escape does not close it.
  let release = () => {}
  const held = new Promise<void>((resolve) => (release = resolve))
  await page.route('**/api/fabrics/*', async (route) => {
    if (route.request().method() === 'DELETE') await held
    await route.continue()
  })
  await expect(dialog).toBeVisible()
  await dialog.getByRole('button', { name: 'Eliminar tela' }).click()
  await expect(dialog.getByText('Eliminando…')).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(dialog).toBeVisible()
  release()
  await expect(page).toHaveURL(/\/telas$/)
  await expect(page.getByText('Todavía no has cargado telas.')).toBeVisible()
})

test('photo, grid, filters, duplicate and archive', async ({ page }) => {
  await page.goto('/telas/nueva')
  await page.getByLabel('Nombre').fill('Lunares')
  await choose(page.getByLabel('Tipo de tela'), 'viscosa')
  await page
    .locator('input[type=file]')
    .setInputFiles({ name: 'tela.png', mimeType: 'image/png', buffer: PNG })
  await expect(page.getByRole('img', { name: 'Foto de portada' })).toBeVisible()
  await page.getByRole('button', { name: 'Guardar tela' }).click()
  await expect(page.getByRole('heading', { name: 'Lunares' })).toBeVisible()
  await expect(page.getByRole('img', { name: 'Lunares' })).toBeVisible()

  // A second fabric, to see the filters narrow the list.
  await page.goto('/telas/nueva')
  await choose(page.getByLabel('Tipo de tela'), 'denim')
  await page.getByRole('button', { name: 'Guardar tela' }).click()
  await expect(page.getByRole('heading', { name: 'Denim' })).toBeVisible()

  await page.goto('/telas')
  const card = page.getByRole('link', { name: /Lunares/ })
  await expect(card.locator('img')).toHaveAttribute(
    'src',
    /\/api\/files\/.+\.(webp|jpg)$/,
  )
  await page.getByRole('button', { name: 'Ver en cuadrícula' }).click()
  await expect(
    page.getByRole('button', { name: 'Ver en cuadrícula' }),
  ).toHaveAttribute('aria-pressed', 'true')
  await choose(page.getByLabel('Tipo', { exact: true }), 'denim')
  await expect(page.getByText('1 de 2 telas')).toBeVisible()
  await expect(card).toBeHidden()
  await choose(page.getByLabel('Tipo', { exact: true }), '')

  await card.click()
  await page.getByRole('button', { name: 'Duplicar' }).click()
  await expect(page).toHaveURL(/\/editar$/)
  await expect(page.getByLabel('Nombre')).toHaveValue('Lunares (copia)')
  await page.getByRole('button', { name: 'Guardar cambios' }).click()
  await expect(
    page.getByRole('heading', { name: 'Lunares (copia)' }),
  ).toBeVisible()

  await page.getByRole('button', { name: 'Archivar' }).click()
  await expect(page.getByText('Archivada', { exact: true })).toBeVisible()
  await page.goto('/telas')
  await expect(page.getByText('2 telas')).toBeVisible()
  await page.getByLabel('Archivadas (1)').check()
  await expect(page.getByText('1 archivada', { exact: true })).toBeVisible()
  await expect(
    page.getByRole('link', { name: /Lunares \(copia\)/ }),
  ).toBeVisible()
  await expect(page.getByRole('link', { name: /Denim/ })).toBeHidden()
})

test('dark mode and coming-soon sections', async ({ page }) => {
  await page.goto('/telas')
  const html = page.locator('html')
  // Light → dark: the button cycles system → light → dark.
  const theme = page.getByRole('button', { name: /^Modo/ })
  while (!(await html.getAttribute('class'))?.includes('dark'))
    await theme.click()
  await expect(html).toHaveClass(/dark/)
  await page.reload()
  await expect(html).toHaveClass(/dark/)

  // Patrones is out of the menu for now (CO-83); its page still opens.
  await page.goto('/patrones')
  await expect(page.getByRole('heading', { name: 'Patrones' })).toBeVisible()
  await expect(page.getByText('Próximamente')).toBeVisible()
  await page.getByRole('link', { name: 'Ir a Telas' }).click()
  await expect(page).toHaveURL(/\/telas$/)
})

test('a fabric that does not exist shows a way back', async ({ page }) => {
  await page.goto('/telas/no-existe')
  await expect(
    page.getByRole('heading', { name: 'Esta tela no existe' }),
  ).toBeVisible()
  await expect(page.getByRole('link', { name: 'Ir a Telas' })).toBeVisible()
})

test('unknown routes show the not found page', async ({ page }) => {
  await page.goto('/no-existe')
  await expect(
    page.getByRole('heading', { name: 'Esta página no existe' }),
  ).toBeVisible()
})

test('the fabric form is in groups: closed ones say what they hold, an error opens its own', async ({
  page,
}) => {
  await page.goto('/telas/nueva')
  await page.getByRole('button', { name: 'Completa' }).click()
  const group = (title: string) =>
    page
      .locator('details')
      .filter({ has: page.getByRole('heading', { name: title, exact: true }) })
  await expect(page.locator('details h2')).toHaveText([
    'La tela',
    'Cantidad y compra',
    'Cómo es',
    'Cuidado y costura',
    'Orden y notas',
  ])
  for (const title of ['La tela', 'Cantidad y compra'])
    await expect(group(title)).toHaveAttribute('open', '')
  await expect(group('Orden y notas').locator('summary')).toContainText(
    'Sin datos',
  )

  await page.getByLabel('Nombre').fill('Con error')
  await openGroup(page, 'Cómo es')
  await page.getByLabel('Elasticidad (%)').fill('mucha')
  await openGroup(page, 'Cómo es')
  await expect(page.getByLabel('Elasticidad (%)')).toBeHidden()
  await expect(group('Cómo es').locator('summary')).toContainText(
    'estira mucha%',
  )
  await page.getByRole('button', { name: 'Guardar tela' }).click()
  await expect(page.getByRole('alert')).toContainText('tienen que ser números')
  await expect(page.getByLabel('Elasticidad (%)')).toBeVisible()
})

test('yarns, filaments and notions have the same groups', async ({ page }) => {
  for (const [path, titles] of [
    [
      '/lanas/nueva',
      [
        'La lana',
        'Cantidad y compra',
        'Cómo es',
        'Para tejer y cuidado',
        'Orden y notas',
      ],
    ],
    [
      '/filamentos/nuevo',
      ['El filamento', 'Cantidad y compra', 'Orden y notas'],
    ],
    ['/merceria/nueva', ['Qué es', 'Cantidad y compra', 'Orden y notas']],
  ] as const) {
    await page.goto(path)
    await expect(page.locator('details h2')).toHaveText([...titles])
    await expect(page.locator('details[open] h2')).toHaveText(
      titles.slice(0, 2),
    )
    await expect(page.locator('summary').last()).toContainText('Sin datos')
  }
})
