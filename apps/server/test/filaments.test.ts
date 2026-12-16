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

const pla = (over: Record<string, unknown> = {}) => ({
  brand: 'Marca',
  material: 'pla',
  color: 'azul',
  colorHex: '#1E90FF',
  diameter: 1.75,
  netGrams: 1000,
  spoolGrams: 220,
  grams: 1000,
  log: [
    { id: 'a', date: '2026-12-16', kind: 'used', grams: 35, note: 'Llavero' },
  ],
  nozzleTemp: '200–220',
  bedTemp: '60',
  openedAt: '2026-12-01',
  ...over,
})

test('create, list, get, update and delete a filament', async () => {
  const created = await send(`${base}/filaments`, 'POST', pla())
  assert.equal(created.status, 201)
  const f = (await created.json()) as Record<string, unknown>
  assert.equal(f.colorHex, '#1e90ff')
  assert.equal(f.material, 'pla')
  assert.deepEqual(f.log, pla().log)
  assert.equal(f.driedAt, '')
  assert.equal(f.archived, false)
  const list = (await (await fetch(`${base}/filaments`)).json()) as unknown[]
  assert.equal(list.length, 1)
  const updated = await send(
    `${base}/filaments/${f.id}`,
    'PUT',
    pla({ grams: 500 }),
  )
  assert.equal(((await updated.json()) as { grams: number }).grams, 500)
  const exported = (await (await fetch(`${base}/export`)).json()) as {
    filaments: unknown[]
  }
  assert.equal(exported.filaments.length, 1)
  assert.equal((await send(`${base}/filaments/${f.id}`, 'DELETE')).status, 204)
  assert.equal((await fetch(`${base}/filaments/${f.id}`)).status, 404)
})

test('refuses what makes no sense, with a message', async () => {
  const bad: [Record<string, unknown>, RegExp][] = [
    [{ name: '', brand: '', color: '', material: null }, /nombre, la marca/],
    [{ material: 'oro' }, /^Material/],
    [{ diameter: 3 }, /^Diámetro/],
    [{ colorHex: 'azul' }, /^Muestra de color/],
    [{ grams: -1 }, /^Gramos al cargarla/],
    [{ netGrams: 0 }, /^Peso neto/],
    [
      { log: [{ id: 'x', date: '2026-12-16', kind: 'gone', grams: 1 }] },
      /tipo/,
    ],
    [
      { log: [{ id: 'x', date: '2026-12-16', kind: 'used', grams: 0 }] },
      /^Gramos de la entrada/,
    ],
    [{ openedAt: 'ayer' }, /^Abierta el/],
  ]
  for (const [over, message] of bad) {
    const res = await send(`${base}/filaments`, 'POST', pla(over))
    assert.equal(res.status, 400, JSON.stringify(over))
    assert.match(((await res.json()) as { error: string }).error, message)
  }
})
