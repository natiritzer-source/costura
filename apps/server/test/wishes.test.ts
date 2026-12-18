// CO-93: the wishlist, and fabrics marked as a wish moving to it.
import { test, before, after } from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, mkdirSync, mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import type { AddressInfo } from 'node:net'
import { createFabricStore } from '../src/fabrics/store.ts'
import { createProjectStore } from '../src/projects/store.ts'
import { createServer } from '../src/server.ts'
import { moveWishFabrics } from '../src/wishes/migrate.ts'
import { createWishStore } from '../src/wishes/store.ts'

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
const json = async <T>(res: Response | Promise<Response>) =>
  (await (await res).json()) as T
type Wish = Record<string, unknown> & { id: string }
const png = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
  'base64',
)

test('a wish is kept, changed, checked and deleted', async () => {
  const res = await send(`${base}/wishes`, 'POST', {
    kind: 'fabric',
    name: 'Gabardina azul',
    url: 'https://www.telas.com/gabardina-azul',
    quantity: 2.5,
  })
  assert.equal(res.status, 201)
  const wish = await json<Wish>(res)
  assert.deepEqual(
    [wish.kind, wish.name, wish.url, wish.cover, wish.bought, wish.quantity],
    [
      'fabric',
      'Gabardina azul',
      'https://www.telas.com/gabardina-azul',
      null,
      false,
      2.5,
    ],
  )
  const { id, createdAt: _c, updatedAt: _u, ...input } = wish
  void _c
  void _u
  const bought = await json<Wish>(
    send(`${base}/wishes/${id}`, 'PUT', { ...input, bought: true }),
  )
  assert.equal(bought.bought, true)
  const exported = await json<{ wishes: Wish[] }>(fetch(`${base}/export`))
  assert.ok(exported.wishes.some((w) => w.id === id))
  assert.equal((await send(`${base}/wishes/${id}`, 'DELETE')).status, 204)
  assert.equal((await fetch(`${base}/wishes/${id}`)).status, 404)
})

test('a wish needs a name and a kind of the list', async () => {
  for (const bad of [
    { kind: 'fabric', name: '' },
    { kind: 'zapatos', name: 'Algo' },
    { name: 'Sin tipo' },
    { kind: 'yarn', name: 'Lana', quantity: -1 },
    { kind: 'yarn', name: 'Lana', bought: 'sí' },
  ])
    assert.equal((await send(`${base}/wishes`, 'POST', bad)).status, 400)
})

test("a wish's picture goes when the wish goes", async () => {
  const { id: photo } = await json<{ id: string }>(
    fetch(`${base}/files`, {
      method: 'POST',
      headers: { 'Content-Type': 'image/png' },
      body: png,
    }),
  )
  const wish = await json<Wish>(
    send(`${base}/wishes`, 'POST', {
      kind: 'notion',
      name: 'Botones nácar',
      cover: photo,
    }),
  )
  assert.ok(existsSync(path.join(dataDir, 'files', photo)))
  await send(`${base}/wishes/${wish.id}`, 'DELETE')
  assert.equal(existsSync(path.join(dataDir, 'files', photo)), false)
})

test('a project row can be a wish, and old projects get no wish', async () => {
  const res = await send(`${base}/projects`, 'POST', {
    title: 'Pantalón',
    fabrics: [{ wishId: 'w1', neededMeters: 2.5 }],
    notions: [{ wishId: 'w2' }],
    filaments: [{ wishId: 'w3' }],
    purchases: [
      {
        id: 'c1',
        text: 'Gabardina',
        kind: 'fabric',
        url: 'https://www.telas.com/gabardina-azul',
      },
    ],
  })
  assert.equal(res.status, 201)
  const p = await json<{
    fabrics: { fabricId: null; wishId: string }[]
    notions: { wishId: string }[]
    filaments: { wishId: string }[]
    purchases: { url: string }[]
  }>(res)
  assert.deepEqual([p.fabrics[0].fabricId, p.fabrics[0].wishId], [null, 'w1'])
  assert.equal(p.notions[0].wishId, 'w2')
  assert.equal(p.filaments[0].wishId, 'w3')
  assert.equal(p.purchases[0].url, 'https://www.telas.com/gabardina-azul')
  // A row with nothing still fails.
  assert.equal(
    (
      await send(`${base}/projects`, 'POST', {
        title: 'Vacío',
        fabrics: [{ neededMeters: 1 }],
      })
    ).status,
    400,
  )
})

test('fabrics marked as a wish move to the wishlist, once', async () => {
  const dir = mkdtempSync(path.join(tmpdir(), 'costura-data-'))
  mkdirSync(dir, { recursive: true })
  const now = '2026-12-01T00:00:00.000Z'
  writeFileSync(
    path.join(dir, 'telas.json'),
    JSON.stringify({
      version: 1,
      fabrics: [
        {
          id: 'f-deseo',
          name: 'Seda verde',
          type: 'seda',
          storeUrl: 'https://telas.com/seda',
          meters: 1.5,
          photos: [{ full: 'a.jpg', thumb: 'b.jpg' }],
          wish: true,
          createdAt: now,
          updatedAt: now,
        },
        {
          id: 'f-mia',
          name: 'Lino',
          type: 'lino',
          photos: [],
          wish: false,
          createdAt: now,
          updatedAt: now,
        },
      ],
    }),
  )
  const fabrics = createFabricStore(dir)
  const projects = createProjectStore(dir)
  const wishes = createWishStore(dir)
  const project = await projects.create({
    ...(await json<Record<string, unknown>>(
      send(`${base}/projects`, 'POST', { title: 'Molde' }),
    )),
    fabrics: [
      {
        fabricId: 'f-deseo',
        wishId: null,
        wanted: '',
        use: 'forro',
        neededMeters: 1,
        usedMeters: null,
        url: '',
        cover: null,
      },
    ],
  } as never)

  assert.equal(await moveWishFabrics({ fabrics, projects, wishes }), 1)
  const [wish] = await wishes.list()
  assert.deepEqual(
    [wish.kind, wish.name, wish.url, wish.cover, wish.bought, wish.quantity],
    ['fabric', 'Seda verde', 'https://telas.com/seda', 'b.jpg', false, 1.5],
  )
  assert.deepEqual(
    (await fabrics.list()).map((f) => f.id),
    ['f-mia'],
  )
  const row = (await projects.get(project.id))!.fabrics[0]
  assert.deepEqual(
    [row.fabricId, row.wishId, row.use],
    [null, wish.id, 'forro'],
  )

  // Again: nothing left to move.
  assert.equal(await moveWishFabrics({ fabrics, projects, wishes }), 0)
  assert.equal((await wishes.list()).length, 1)
})
