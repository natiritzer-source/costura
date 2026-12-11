import { test, before, after } from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import type { AddressInfo } from 'node:net'
import { createServer } from '../src/server.ts'

const dataDir = mkdtempSync(path.join(tmpdir(), 'costura-data-'))
const server = createServer({
  webDir: mkdtempSync(path.join(tmpdir(), 'costura-web-')),
  dataDir,
})
let base = ''
before(async () => {
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve))
  base = `http://127.0.0.1:${(server.address() as AddressInfo).port}/api`
})
after(() => server.close())

const send = (url: string, method: string, body?: unknown) =>
  fetch(url, {
    method,
    headers: body === undefined ? {} : { 'Content-Type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  })

const button = (over: Record<string, unknown> = {}) => ({
  category: 'button',
  color: 'nácar',
  quantity: 6,
  width: 15,
  details: { type: '4 agujeros', material: 'nácar' },
  ...over,
})

test('meta is empty with no data', async () => {
  assert.deepEqual(await (await fetch(`${base}/meta`)).json(), {
    locations: [],
    tags: [],
  })
})

test('create, list, get, update and delete a notion', async () => {
  const created = await send(
    `${base}/notions`,
    'POST',
    button({ location: 'Lata de galletas', tags: ['camisa'] }),
  )
  assert.equal(created.status, 201)
  const n = (await created.json()) as Record<string, unknown>
  assert.equal(n.category, 'button')
  assert.equal(n.quantity, 6)
  assert.equal(n.format, null)
  assert.equal(n.meters, null)
  assert.equal(n.archived, false)
  assert.deepEqual(n.photos, [])
  assert.equal(
    ((await (await fetch(`${base}/notions`)).json()) as unknown[]).length,
    1,
  )
  assert.equal((await fetch(`${base}/notions/${n.id}`)).status, 200)
  const updated = await send(
    `${base}/notions/${n.id}`,
    'PUT',
    button({ quantity: 5 }),
  )
  assert.equal(((await updated.json()) as { quantity: number }).quantity, 5)
  assert.equal((await send(`${base}/notions/${n.id}`, 'DELETE')).status, 204)
  assert.equal((await fetch(`${base}/notions/${n.id}`)).status, 404)
})

test('formats and fullness follow the category', async () => {
  const ok = [
    { category: 'zipper', format: 'finished', quantity: 2, length: 20 },
    { category: 'zipper', format: 'continuous', meters: 3 },
    {
      category: 'thread',
      format: 'one',
      fullness: 'half',
      details: { colorNumber: '102' },
    },
    { category: 'thread', format: 'many', quantity: 4 },
    {
      category: 'boning',
      format: 'pieces',
      quantity: 10,
      length: 30,
      width: 6,
    },
    { category: 'support', quantity: 2, details: { unit: 'pairs' } },
  ]
  for (const body of ok)
    assert.equal(
      (await send(`${base}/notions`, 'POST', body)).status,
      201,
      JSON.stringify(body),
    )
  const bad = [
    { category: 'needle' },
    { category: 'zipper' },
    { category: 'zipper', format: 'one' },
    { category: 'button', format: 'finished' },
    { category: 'thread', format: 'one', fullness: 'overflowing' },
    button({ quantity: -1 }),
    button({ width: 2000 }),
    button({ details: { Type: 'x' } }),
    button({ details: { type: 'x'.repeat(81) } }),
    button({
      details: Object.fromEntries(
        Array.from({ length: 13 }, (_, i) => [`k${'abcdefghijklm'[i]}`, 'x']),
      ),
    }),
  ]
  for (const body of bad)
    assert.equal(
      (await send(`${base}/notions`, 'POST', body)).status,
      400,
      JSON.stringify(body),
    )
})

test('meta joins locations and tags from fabrics and notions', async () => {
  await send(
    `${base}/notions`,
    'POST',
    button({ location: 'Cajón', tags: ['verano', 'abrigo'] }),
  )
  await send(`${base}/fabrics`, 'POST', {
    type: 'lino',
    location: 'Caja azul',
    tags: ['verano'],
  })
  const meta = (await (await fetch(`${base}/meta`)).json()) as {
    locations: string[]
    tags: string[]
  }
  // The notion with «Lata de galletas» and «camisa» was deleted in an earlier test.
  assert.deepEqual(meta.locations, ['Caja azul', 'Cajón'])
  assert.deepEqual(meta.tags, ['abrigo', 'verano'])
})

test('a photo used by a fabric survives deleting the notion that also used it', async () => {
  const png = Buffer.from(
    'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
    'base64',
  )
  const id = (
    (await (
      await fetch(`${base}/files`, {
        method: 'POST',
        headers: { 'Content-Type': 'image/png' },
        body: png,
      })
    ).json()) as { id: string }
  ).id
  const photo = { full: id, thumb: id }
  await send(`${base}/fabrics`, 'POST', { type: 'lino', photos: [photo] })
  const n = (await (
    await send(`${base}/notions`, 'POST', button({ photos: [photo] }))
  ).json()) as { id: string }
  await send(`${base}/notions/${n.id}`, 'DELETE')
  assert.equal(existsSync(path.join(dataDir, 'files', id)), true)
})
