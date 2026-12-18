import { test, before, after } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import type { AddressInfo } from 'node:net'
import { createPeopleStore } from '../src/people/store.ts'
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
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
type Person = {
  id: string
  name: string
  isMe: boolean
  notes: string
  size: string
  sizeTable: string | null
  takes: unknown[]
}

const take = {
  id: 't1',
  date: '2026-12-12',
  values: { bust: 90, waist: 72.5 },
  custom: [{ name: 'Largo de falda', value: 60 }],
}

test('a person keeps notes and measurement takes', async () => {
  const res = await send(`${base}/people`, 'POST', {
    name: 'Ana',
    notes: 'Prefiere talle alto',
    takes: [take],
  })
  assert.equal(res.status, 201)
  const ana = (await res.json()) as Person
  assert.equal(ana.notes, 'Prefiere talle alto')
  assert.deepEqual(ana.takes, [take])
  const plain = (await (
    await send(`${base}/people`, 'POST', { name: 'Sin medidas' })
  ).json()) as Person
  assert.deepEqual([plain.notes, plain.takes], ['', []])
})

test('measurement validation', async () => {
  const bad = [
    { name: 'x', takes: [{ ...take, values: { nose: 3 } }] },
    { name: 'x', takes: [{ ...take, values: { waist: 0 } }] },
    { name: 'x', takes: [{ ...take, values: { waist: 301 } }] },
    { name: 'x', takes: [{ ...take, values: { waist: 'mucho' } }] },
    { name: 'x', takes: [{ ...take, date: '12/12/2026' }] },
    { name: 'x', takes: [{ ...take, id: '' }] },
    { name: 'x', takes: [{ ...take, custom: [{ name: '', value: 3 }] }] },
    {
      name: 'x',
      takes: [{ ...take, custom: [{ name: 'x'.repeat(41), value: 3 }] }],
    },
    {
      name: 'x',
      takes: [
        {
          ...take,
          custom: Array.from({ length: 31 }, (_, i) => ({
            name: `m${i}`,
            value: 1,
          })),
        },
      ],
    },
    { name: 'x', notes: 'x'.repeat(5001) },
    { name: 'x', size: 'x'.repeat(21) },
    { name: 'x', sizeTable: 'otra' },
  ]
  for (const b of bad)
    assert.equal(
      (await send(`${base}/people`, 'POST', b)).status,
      400,
      JSON.stringify(b).slice(0, 80),
    )
})

test('choosing who is «yo» keeps the other person measurements', async () => {
  const a = (await (
    await send(`${base}/people`, 'POST', {
      name: 'A',
      isMe: true,
      notes: 'n',
      size: 'M',
      sizeTable: 'women',
      takes: [take],
    })
  ).json()) as Person
  await send(`${base}/people`, 'POST', { name: 'B', isMe: true })
  const after = (await (await fetch(`${base}/people/${a.id}`)).json()) as Person
  assert.equal(after.isMe, false)
  assert.equal(after.notes, 'n')
  assert.deepEqual(after.takes, [take])
  assert.deepEqual([after.size, after.sizeTable], ['M', 'women'])
})

test('a person saved before measurements existed reads with defaults', async () => {
  const dir = mkdtempSync(path.join(tmpdir(), 'costura-old-'))
  writeFileSync(
    path.join(dir, 'personas.json'),
    JSON.stringify({
      people: [
        {
          id: 'old',
          name: 'Vieja',
          isMe: false,
          createdAt: '2026-12-12',
          updatedAt: '2026-12-12',
        },
      ],
    }),
  )
  const old = await createPeopleStore(dir).get('old')
  assert.deepEqual([old?.notes, old?.takes], ['', []])
  assert.deepEqual([old?.size, old?.sizeTable], ['', null])
})

test('a cat has its own measures and is never «yo»', async () => {
  const res = await fetch(`${base}/people`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name: 'Michi',
      kind: 'cat',
      isMe: true,
      takes: [
        {
          id: 't1',
          date: '2026-12-17',
          values: { petNeck: 22, petChest: 38.5 },
          custom: [],
        },
      ],
    }),
  })
  assert.equal(res.status, 201)
  const cat = (await res.json()) as {
    kind: string
    isMe: boolean
    takes: { values: Record<string, number> }[]
  }
  assert.equal(cat.kind, 'cat')
  assert.equal(cat.isMe, false)
  assert.deepEqual(cat.takes[0].values, { petNeck: 22, petChest: 38.5 })
  const bad = await fetch(`${base}/people`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name: 'X', kind: 'hamster' }),
  })
  assert.equal(bad.status, 400)
})
