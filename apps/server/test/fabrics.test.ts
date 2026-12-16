import { test, before, after } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import type { AddressInfo } from 'node:net'
import { createFabricStore } from '../src/fabrics/store.ts'
import type { FabricInput } from '../src/fabrics/model.ts'
import { createServer } from '../src/server.ts'

const input = (over: Partial<FabricInput> = {}): FabricInput => ({
  type: 'lino',
  composition: [{ fiber: 'lino', percent: 100 }],
  color: 'azul marino',
  store: 'Telas Pepe',
  storeUrl: 'https://example.com/lino',
  meters: 2.5,
  widthCm: 140,
  notes: '',
  ease: { value: 'medium', source: 'suggested' },
  care: { value: 'Lavarropas a 30 °C', source: 'suggested' },
  shrinkage: { value: '4–8%', source: 'mine' },
  measuredShrinkage: null,
  name: '',
  photos: [],
  weight: null,
  gsm: null,
  structure: null,
  print: null,
  stretchPercent: null,
  drape: null,
  sheerness: null,
  log: [],
  scrap: null,
  wish: false,
  archived: false,
  price: null,
  purchasedAt: '',
  location: '',
  tags: [],
  ...over,
})

const tempDir = () => mkdtempSync(path.join(tmpdir(), 'costura-data-'))

test('list() on a missing file returns []', async () => {
  assert.deepEqual(await createFabricStore(tempDir()).list(), [])
})

test('create, get, update and remove a fabric', async () => {
  const dir = tempDir()
  const store = createFabricStore(dir)
  const created = await store.create(input())
  assert.match(created.id, /^[0-9a-f-]{36}$/)
  assert.equal(created.type, 'lino')
  assert.deepEqual(await store.get(created.id), created)
  // Persisted to disk as JSON.
  const onDisk = JSON.parse(readFileSync(path.join(dir, 'telas.json'), 'utf8'))
  assert.equal(onDisk.fabrics.length, 1)

  await new Promise((r) => setTimeout(r, 5))
  const updated = await store.update(created.id, input({ color: 'verde' }))
  assert.equal(updated?.color, 'verde')
  assert.equal(updated?.createdAt, created.createdAt)
  assert.notEqual(updated?.updatedAt, created.updatedAt)
  assert.equal(await store.update('nope', input()), undefined)

  assert.equal(await store.remove(created.id), true)
  assert.equal(await store.get(created.id), undefined)
  assert.equal(await store.remove(created.id), false)
})

test('concurrent creates keep both', async () => {
  const store = createFabricStore(tempDir())
  await Promise.all([
    store.create(input()),
    store.create(input({ type: 'popelina' })),
  ])
  assert.equal((await createFabricStore(store.dir).list()).length, 2)
})

// ---------- HTTP API ----------
const webDir = mkdtempSync(path.join(tmpdir(), 'costura-web-'))
const server = createServer({ webDir, dataDir: tempDir() })
let base = ''
before(async () => {
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve))
  base = `http://127.0.0.1:${(server.address() as AddressInfo).port}/api/fabrics`
})
after(() => server.close())

const send = (
  url: string,
  method: string,
  body: unknown,
  headers = { 'Content-Type': 'application/json' },
) =>
  fetch(url, {
    method,
    headers,
    body: typeof body === 'string' ? body : JSON.stringify(body),
  })

test('POST then GET /api/fabrics/:id, and the list', async () => {
  const res = await send(base, 'POST', input())
  assert.equal(res.status, 201)
  const created = (await res.json()) as { id: string; color: string }
  const one = await fetch(`${base}/${created.id}`)
  assert.equal(one.status, 200)
  assert.equal(((await one.json()) as { color: string }).color, 'azul marino')
  const list = (await (await fetch(base)).json()) as { id: string }[]
  assert.ok(list.some((f) => f.id === created.id))
})

test('PUT updates, unknown id is 404', async () => {
  const created = (await (await send(base, 'POST', input())).json()) as {
    id: string
  }
  const res = await send(
    `${base}/${created.id}`,
    'PUT',
    input({ color: 'rojo' }),
  )
  assert.equal(res.status, 200)
  assert.equal(((await res.json()) as { color: string }).color, 'rojo')
  assert.equal((await send(`${base}/nope`, 'PUT', input())).status, 404)
  assert.equal((await fetch(`${base}/nope`)).status, 404)
})

test('DELETE returns 204, then 404', async () => {
  const created = (await (await send(base, 'POST', input())).json()) as {
    id: string
  }
  assert.equal(
    (await fetch(`${base}/${created.id}`, { method: 'DELETE' })).status,
    204,
  )
  assert.equal(
    (await fetch(`${base}/${created.id}`, { method: 'DELETE' })).status,
    404,
  )
})

test('rejects invalid bodies', async () => {
  const bad = async (body: unknown, status = 400) => {
    const res = await send(base, 'POST', body)
    assert.equal(res.status, status, JSON.stringify(body))
    assert.equal(
      typeof ((await res.json()) as { error: string }).error,
      'string',
    )
  }
  await bad('{not json')
  await bad(input({ type: '' }))
  await bad(input({ meters: -1 }))
  await bad(input({ storeUrl: 'javascript:alert(1)' }))
  await bad(input({ composition: [{ fiber: 'lino', percent: 150 }] }))
  await bad({ ...input(), ease: { value: 'super', source: 'mine' } })
  await bad(input({ notes: 'x'.repeat(2001) }))
  const noType = await send(base, 'POST', input(), {
    'Content-Type': 'text/plain',
  })
  assert.equal(noType.status, 415)
  const big = await send(
    base,
    'POST',
    JSON.stringify({ ...input(), notes: 'x'.repeat(70_000) }),
  )
  assert.equal(big.status, 413)
})

test('optional fields can be left out', async () => {
  const res = await send(base, 'POST', { type: 'Toalla de playa' })
  assert.equal(res.status, 201)
  const f = (await res.json()) as Record<string, unknown>
  assert.equal(f.color, '')
  assert.equal(f.meters, null)
  assert.deepEqual(f.composition, [])
  assert.equal(f.ease, null)
})

test('old records get defaults', async () => {
  const dir = tempDir()
  const old = {
    ...input(),
    id: 'a',
    createdAt: '2026-12-11T00:00:00.000Z',
    updatedAt: '2026-12-11T00:00:00.000Z',
  } as Record<string, unknown>
  for (const k of [
    'name',
    'photos',
    'weight',
    'gsm',
    'archived',
    'price',
    'purchasedAt',
    'location',
    'tags',
  ])
    delete old[k]
  writeFileSync(
    path.join(dir, 'telas.json'),
    JSON.stringify({ version: 1, fabrics: [old] }),
  )
  const [f] = await createFabricStore(dir).list()
  assert.equal(f.name, '')
  assert.deepEqual(f.photos, [])
  assert.equal(f.weight, null)
  assert.equal(f.gsm, null)
  assert.equal(f.structure, null)
  assert.equal(f.stretchPercent, null)
  assert.equal(f.archived, false)
  assert.equal(f.price, null)
  assert.equal(f.purchasedAt, '')
  assert.equal(f.location, '')
  assert.deepEqual(f.tags, [])
})

test('validates new fields', async () => {
  const ok = await send(
    base,
    'POST',
    input({ name: 'Lunares', weight: 'light', gsm: 120, archived: true }),
  )
  assert.equal(ok.status, 201)
  const f = (await ok.json()) as { name: string; archived: boolean }
  assert.equal(f.name, 'Lunares')
  assert.equal(f.archived, true)
  for (const bad of [
    input({ name: 'x'.repeat(81) }),
    { ...input(), weight: 'pesadísima' },
    input({ gsm: 0 }),
    input({ photos: [{ full: '../telas.json', thumb: 'x' }] }),
    input({
      photos: Array.from({ length: 9 }, () => ({
        full: `${'a'.repeat(8)}-aaaa-aaaa-aaaa-${'a'.repeat(12)}.jpg`,
        thumb: `${'a'.repeat(8)}-aaaa-aaaa-aaaa-${'a'.repeat(12)}.jpg`,
      })),
    }),
  ]) {
    assert.equal(
      (await send(base, 'POST', bad)).status,
      400,
      JSON.stringify(bad).slice(0, 80),
    )
  }
})

test('fabrics keep price, date, location and tags', async () => {
  const res = await send(
    base,
    'POST',
    input({
      price: 12500,
      purchasedAt: '2026-11-30',
      location: 'Caja azul',
      tags: [' verano ', 'verano', 'camisa'],
    }),
  )
  assert.equal(res.status, 201)
  const f = (await res.json()) as FabricInput
  assert.equal(f.price, 12500)
  assert.equal(f.purchasedAt, '2026-11-30')
  assert.equal(f.location, 'Caja azul')
  assert.deepEqual(f.tags, ['verano', 'camisa'])
  for (const bad of [
    input({ price: -1 }),
    input({ purchasedAt: '30/11/2026' }),
    input({ tags: ['x'.repeat(31)] }),
  ]) {
    assert.equal((await send(base, 'POST', bad)).status, 400)
  }
})

test('weave, print, stretch, drape and sheerness are kept and checked', async () => {
  const res = await send(
    base,
    'POST',
    input({
      structure: 'sarga',
      print: 'lunares',
      stretchPercent: 20,
      drape: 'fluid',
      sheerness: 'semi',
    }),
  )
  assert.equal(res.status, 201)
  const f = (await res.json()) as FabricInput
  assert.equal(f.structure, 'sarga')
  assert.equal(f.print, 'lunares')
  assert.equal(f.stretchPercent, 20)
  assert.equal(f.drape, 'fluid')
  assert.equal(f.sheerness, 'semi')
  for (const bad of [
    { ...input(), structure: 'trenzado' },
    { ...input(), print: 'cebra' },
    input({ stretchPercent: -1 }),
    input({ stretchPercent: 301 }),
    { ...input(), drape: 'mucha' },
    { ...input(), sheerness: 'nada' },
  ]) {
    assert.equal((await send(base, 'POST', bad)).status, 400)
  }
})

test('the meter log and the scrap are kept and checked', async () => {
  const log = [
    { id: 'a', date: '2026-12-01', kind: 'added', meters: 1.5, note: 'Saldo' },
    { id: 'b', date: '2026-12-02', kind: 'used', meters: 0.5, note: '' },
  ] as const
  const res = await send(base, 'POST', input({ log: [...log], scrap: 'small' }))
  assert.equal(res.status, 201)
  const f = (await res.json()) as FabricInput
  assert.deepEqual(f.log, log)
  assert.equal(f.scrap, 'small')
  const entry = log[0]
  for (const bad of [
    { ...input(), log: [{ ...entry, kind: 'regalé' }] },
    { ...input(), log: [{ ...entry, meters: 0 }] },
    { ...input(), log: [{ ...entry, date: '' }] },
    { ...input(), log: [{ ...entry, id: '' }] },
    { ...input(), scrap: 'enorme' },
  ]) {
    assert.equal((await send(base, 'POST', bad)).status, 400)
  }
})

test('a quick fabric needs only a name or a type, and can be a wish', async () => {
  const named = await send(
    base,
    'POST',
    input({ type: '', name: 'Seda de la feria', wish: true, meters: null }),
  )
  assert.equal(named.status, 201)
  const f = (await named.json()) as FabricInput
  assert.equal(f.type, '')
  assert.equal(f.wish, true)
  const res = await send(base, 'POST', input({ type: '', name: '' }))
  assert.equal(res.status, 400)
  assert.match(
    ((await res.json()) as { error: string }).error,
    /nombre o elige el tipo/,
  )
  assert.equal(
    (await send(base, 'POST', { ...input(), wish: 'sí' })).status,
    400,
  )
})
