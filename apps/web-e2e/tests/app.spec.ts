// Runs first (files run in name order) and creates no data: the fabrics tests
// start from an empty stash.
import { expect, test } from '@playwright/test'
import { readFileSync } from 'node:fs'
import { choose } from './choose.ts'

test('the menu is grouped like Threadloop, Telas, Lanas and Mercería together', async ({
  page,
}) => {
  await page.goto('/')
  const nav = page.getByRole('navigation', { name: 'Secciones' })
  await expect(nav.getByRole('link')).toHaveText([
    'Inicio',
    'Telas',
    'Lanas',
    'Mercería',
    'Filamentos',
    'Wishlist',
    /Proyectos/,
    /Medidas/,
  ])
  for (const group of ['Inventario', 'Deseos', 'Costura', 'Tú'])
    await expect(nav.getByText(group, { exact: true })).toBeVisible()
  await expect(page.getByRole('link', { name: 'Ajustes' })).toBeVisible()
})

test('empty home invites to add and the roulette waits', async ({ page }) => {
  await page.goto('/')
  await expect(
    page.getByText('Todavía no cargaste nada.', { exact: false }),
  ).toBeVisible()
  await expect(
    page.getByRole('button', { name: 'Elegir una tela' }),
  ).toBeDisabled()
  await expect(
    page.getByRole('link', { name: 'Agregar mercería' }),
  ).toBeVisible()
})

test('old /compras goes to Tareas y compras', async ({ page }) => {
  await page.goto('/compras')
  await expect(page).toHaveURL(/\/tareas$/)
  await expect(
    page.getByRole('heading', { name: 'Tareas y compras' }),
  ).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Sueltas' })).toBeVisible()
})

test('settings: the theme changes everywhere at once, and export downloads a file', async ({
  page,
}) => {
  await page.goto('/ajustes')
  await page.getByText('Oscuro', { exact: true }).click()
  await expect(page.locator('html')).toHaveClass(/dark/)
  await expect(page.getByRole('button', { name: /^Modo oscuro/ })).toBeVisible()
  await page.getByText('Claro', { exact: true }).click()
  await expect(page.locator('html')).not.toHaveClass(/dark/)

  const copies = page.getByRole('region', { name: 'Copias de seguridad' })
  await expect(copies.getByText('Todavía no hay copias.')).toBeVisible()
  await expect(copies.getByText(/costura-e2e-.*-copias/)).toBeVisible()

  const download = page.waitForEvent('download')
  await page.getByRole('link', { name: 'Exportar tus datos' }).click()
  const file = await download
  expect(file.suggestedFilename()).toMatch(/^costura-\d{4}-\d{2}-\d{2}\.json$/)
  const body = JSON.parse(readFileSync(await file.path(), 'utf8')) as {
    app: string
    fabrics: unknown[]
  }
  expect(body.app).toBe('costura')
  expect(body.fabrics).toEqual([])
})

test('every list has its own arrow, away from the border', async ({ page }) => {
  for (const path of [
    '/telas/nueva',
    '/lanas/nueva',
    '/merceria/nueva',
    '/proyectos/nuevo',
  ]) {
    await page.goto(path)
    // The closed groups too.
    await page
      .locator('main details:not([open]) > summary')
      .evaluateAll((all) => all.forEach((el) => (el as HTMLElement).click()))
    // The browser's own lists are gone: only HeroUI's, that hides one inside.
    await expect(
      page.locator('main [aria-haspopup=listbox]').first(),
    ).toBeVisible()
    const gaps = await page
      .locator('main [aria-haspopup=listbox]')
      .evaluateAll((all) =>
        all.map((el) => {
          const arrow = el.querySelector(
            '[data-slot=select-default-indicator]',
          )!
          return (
            el.getBoundingClientRect().right -
            arrow.getBoundingClientRect().right
          )
        }),
      )
    for (const gap of gaps) {
      expect(gap, path).toBeGreaterThanOrEqual(8)
      expect(gap, path).toBeLessThanOrEqual(16)
    }
  }
})

test('a list works with the keyboard alone', async ({ page }) => {
  await page.goto('/merceria/nueva')
  const list = page.getByRole('button', { name: /Categoría/ })
  await list.focus()
  await page.keyboard.press('Enter')
  await expect(page.getByRole('listbox')).toBeVisible()
  await page.keyboard.type('bot')
  await page.keyboard.press('Enter')
  await expect(page.getByRole('listbox')).toHaveCount(0)
  await expect(list).toContainText('Botón')
  await expect(list).toBeFocused()
})

test('the theme is violet on white, with its own title font', async ({
  page,
}) => {
  await page.goto('/ajustes')
  const looks = () =>
    page.evaluate(() => {
      const style = (el: Element) => getComputedStyle(el)
      const root = style(document.documentElement)
      return {
        page: style(document.body).backgroundColor,
        accent: root.getPropertyValue('--accent').trim(),
        title: style(document.querySelector('h1')!).fontFamily,
      }
    })
  await page.getByText('Claro', { exact: true }).click()
  const light = await looks()
  expect(light.page).toMatch(/^(oklch\(1 0 0\)|rgb\(255, 255, 255\))$/)
  expect(light.accent).toMatch(/295\)$/)
  expect(light.title).toContain('Bricolage')
  await page.getByText('Oscuro', { exact: true }).click()
  expect((await looks()).page).not.toBe(light.page)
})

test('on the phone the menu says where you are and takes you elsewhere', async ({
  page,
}) => {
  await page.setViewportSize({ width: 375, height: 812 })
  await page.goto('/telas/nueva')
  await expect(page.getByRole('button', { name: 'Sección' })).toContainText(
    'Telas',
  )
  // Every section once, Inicio and Ajustes (both out of a group) included.
  await page.getByRole('button', { name: 'Sección' }).click()
  await expect(page.getByRole('listbox').getByRole('option')).toHaveText([
    'Inicio',
    'Telas',
    'Lanas',
    'Mercería',
    'Filamentos',
    'Wishlist',
    'Proyectos',
    'Medidas',
    'Ajustes',
  ])
  await page.keyboard.press('Escape')
  await choose(page.getByRole('button', { name: 'Sección' }), '/lanas')
  await expect(page).toHaveURL(/\/lanas$/)
  await expect(page.getByRole('heading', { name: 'Lanas' })).toBeVisible()
  // Out of the menu, but the list still says where you are.
  await page.goto('/tareas')
  await expect(page.getByRole('button', { name: 'Sección' })).toContainText(
    'Tareas y compras',
  )
})
