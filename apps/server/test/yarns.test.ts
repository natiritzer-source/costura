import { test, before, after } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import type { AddressInfo } from 'node:net'
import { createServer } from '../src/server.ts'

const server = createServer({
  webDir: mkdtempSync(path.join(tmpdir(), 'costura-web-')),
  dataDir: mkdtempSync(path.join(tmpdir(), 'costura-data-')),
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

const merino = (over: Record<string, unknown> = {}) => ({
  name: 'Merino suave',
  brand: 'Marca',
  color: 'verde musgo',
  colorNumber: '12',
  dyeLot: '4512',
  thickness: 3,
  composition: [{ fiber: 'merino', percent: 100 }],
  ballGrams: 50,
  ballMeters: 120,
  balls: 3,
  looseGrams: 20,
  needles: '4–4,5',
  gaugeStitches: 22,
  gaugeRows: 30,
  wash: 'hand',
  ...over,
})

test('create, list, get, update and delete a yarn', async () => {
  const created = await send(`${base}/yarns`, 'POST', merino())
  assert.equal(created.status, 201)
  const y = (await created.json()) as Record<string, unknown>
  for (const [key, value] of Object.entries(merino()))
    assert.deepEqual(y[key], value, key)
  assert.equal(y.hook, '')
  assert.equal(y.myStitches, null)
  assert.equal(y.archived, false)
  const list = (await (await fetch(`${base}/yarns`)).json()) as unknown[]
  assert.equal(list.length, 1)
  const updated = await send(
    `${base}/yarns/${y.id}`,
    'PUT',
    merino({ balls: 0 }),
  )
  assert.equal(((await updated.json()) as { balls: number }).balls, 0)
  assert.equal((await send(`${base}/yarns/${y.id}`, 'DELETE')).status, 204)
  assert.equal((await fetch(`${base}/yarns/${y.id}`)).status, 404)
})

test('refuses what makes no sense, with a message', async () => {
  const bad: [Record<string, unknown>, RegExp][] = [
    [{ name: '', brand: '', color: '' }, /nombre, la marca o el color/],
    [{ thickness: 8 }, /^Grosor/],
    [{ thickness: 2.5 }, /^Grosor/],
    [{ balls: -1 }, /^Ovillos/],
    [{ balls: 1.5 }, /^Ovillos/],
    [{ ballMeters: 0 }, /^Metros por ovillo/],
    [{ wash: 'boil' }, /^Lavado/],
    [{ composition: [{ fiber: '', percent: 10 }] }, /^Fibra/],
  ]
  for (const [over, message] of bad) {
    const res = await send(`${base}/yarns`, 'POST', merino(over))
    assert.equal(res.status, 400, JSON.stringify(over))
    assert.match(((await res.json()) as { error: string }).error, message)
  }
})

test('yarn photos survive other deletions and go with the yarn', async () => {
  const upload = async () => {
    const res = await fetch(`${base}/files`, {
      method: 'POST',
      headers: { 'Content-Type': 'image/png' },
      body: new Uint8Array([1, 2, 3]),
    })
    return ((await res.json()) as { id: string }).id
  }
  const photos = [{ full: await upload(), thumb: await upload() }]
  const create = async (url: string, body: unknown) =>
    ((await (await send(url, 'POST', body)).json()) as { id: string }).id
  const yarn = await create(`${base}/yarns`, merino({ photos }))
  const fabric = await create(`${base}/fabrics`, { type: 'lino', photos })
  const status = async () =>
    (await fetch(`${base}/files/${photos[0].full}`)).status
  await send(`${base}/fabrics/${fabric}`, 'DELETE')
  assert.equal(await status(), 200)
  await send(`${base}/yarns/${yarn}`, 'DELETE')
  assert.equal(await status(), 404)
})

test('yarns are in the export and in the shared places and tags', async () => {
  await send(
    `${base}/yarns`,
    'POST',
    merino({ location: 'Canasto', tags: ['invierno'] }),
  )
  const meta = await (await fetch(`${base}/meta`)).json()
  assert.deepEqual(meta, { locations: ['Canasto'], tags: ['invierno'] })
  const body = (await (await fetch(`${base}/export`)).json()) as {
    yarns: unknown[]
  }
  assert.equal(body.yarns.length, 1)
})
