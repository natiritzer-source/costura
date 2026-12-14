import { test, before, after } from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import type { AddressInfo } from 'node:net'
import { createProjectStore } from '../src/projects/store.ts'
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
const json = async <T>(res: Response | Promise<Response>) =>
  (await (await res).json()) as T
type Project = Record<string, unknown> & { id: string; madeFor: string[] }
type Person = { id: string; name: string; isMe: boolean }

test('a project needs only a title, and gets defaults', async () => {
  const res = await send(`${base}/projects`, 'POST', {
    title: 'Camisa de lino',
  })
  assert.equal(res.status, 201)
  const p = await json<Project>(res)
  assert.equal(p.status, 'idea')
  assert.deepEqual(
    [p.photos, p.tags, p.madeFor, p.patterns, p.fabrics, p.notions],
    [[], [], [], [], [], []],
  )
  assert.equal(p.startedAt, '')
  const updated = await json<Project>(
    send(`${base}/projects/${p.id}`, 'PUT', {
      title: 'Camisa',
      status: 'inProgress',
      startedAt: '2026-12-01',
    }),
  )
  assert.equal(updated.status, 'inProgress')
  assert.equal((await send(`${base}/projects/${p.id}`, 'DELETE')).status, 204)
  assert.equal((await fetch(`${base}/projects/${p.id}`)).status, 404)
})

test('project validation', async () => {
  const ok = {
    title: 'Vestido',
    status: 'done',
    description: 'x',
    deadline: '2026-12-24',
    tags: ['verano'],
    patterns: [{ name: 'Wiksten Shift', size: 'M', notes: 'alargué 3 cm' }],
    fabrics: [{ fabricId: 'f1', use: 'delantero', usedMeters: 1.2 }],
    notions: [{ notionId: 'n1', usedAmount: 5 }],
  }
  assert.equal((await send(`${base}/projects`, 'POST', ok)).status, 201)
  const bad = [
    {},
    { title: '' },
    { title: 'x'.repeat(121) },
    { title: 'x', status: 'sewing' },
    { title: 'x', deadline: '24/12/2026' },
    { title: 'x', patterns: Array.from({ length: 6 }, () => ({ name: 'p' })) },
    { title: 'x', patterns: [{ name: '' }] },
    { title: 'x', fabrics: [{ fabricId: 'f1', usedMeters: -1 }] },
    { title: 'x', fabrics: [{ usedMeters: 1 }] },
    { title: 'x', notions: [{ notionId: 'n1', usedAmount: 'mucho' }] },
    { title: 'x', madeFor: ['nobody'] },
  ]
  for (const body of bad)
    assert.equal(
      (await send(`${base}/projects`, 'POST', body)).status,
      400,
      JSON.stringify(body),
    )
})

test('people: create, only one is me, and deleting one removes it from projects', async () => {
  const ana = await json<Person>(
    send(`${base}/people`, 'POST', { name: 'Ana', isMe: true }),
  )
  const mama = await json<Person>(
    send(`${base}/people`, 'POST', { name: 'Mamá' }),
  )
  assert.equal(mama.isMe, false)
  assert.equal((await send(`${base}/people`, 'POST', { name: '' })).status, 400)
  await send(`${base}/people/${mama.id}`, 'PUT', { name: 'Mamá', isMe: true })
  const people = await json<Person[]>(fetch(`${base}/people`))
  assert.deepEqual(
    people.filter((p) => p.isMe).map((p) => p.id),
    [mama.id],
  )

  const project = await json<Project>(
    send(`${base}/projects`, 'POST', {
      title: 'Saco',
      madeFor: [ana.id, mama.id],
    }),
  )
  assert.deepEqual(project.madeFor, [ana.id, mama.id])
  assert.equal((await send(`${base}/people/${mama.id}`, 'DELETE')).status, 204)
  const after = await json<Project>(fetch(`${base}/projects/${project.id}`))
  assert.deepEqual(after.madeFor, [ana.id])
})

test('project photos are kept until no project, fabric or notion uses them', async () => {
  const png = Buffer.from(
    'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
    'base64',
  )
  const id = (
    await json<{ id: string }>(
      fetch(`${base}/files`, {
        method: 'POST',
        headers: { 'Content-Type': 'image/png' },
        body: png,
      }),
    )
  ).id
  const p = await json<Project>(
    send(`${base}/projects`, 'POST', {
      title: 'Con foto',
      photos: [{ full: id, thumb: id }],
    }),
  )
  // A fabric with the same photo is deleted: the project still uses it.
  const f = await json<{ id: string }>(
    send(`${base}/fabrics`, 'POST', {
      type: 'lino',
      photos: [{ full: id, thumb: id }],
    }),
  )
  await send(`${base}/fabrics/${f.id}`, 'DELETE')
  assert.equal(existsSync(path.join(dataDir, 'files', id)), true)
  await send(`${base}/projects/${p.id}`, 'DELETE')
  assert.equal(existsSync(path.join(dataDir, 'files', id)), false)
})

test('export includes projects and people', async () => {
  const body = await json<{ projects: unknown[]; people: unknown[] }>(
    fetch(`${base}/export`),
  )
  assert.ok(body.projects.length > 0)
  assert.ok(body.people.length > 0)
})

test('materials: needed, to buy and other materials', async () => {
  const body = {
    title: 'Abrigo',
    fabrics: [
      {
        fabricId: 'f1',
        use: 'exterior',
        neededMeters: 2.5,
        usedMeters: null,
      },
      { fabricId: null, wanted: 'Forro de viscosa', neededMeters: 1.8 },
    ],
    notions: [{ notionId: null, wanted: 'Botones de 2 cm', neededAmount: 6 }],
    others: [{ name: 'Guata', amount: '1 m', price: 3500 }],
  }
  const res = await send(`${base}/projects`, 'POST', body)
  assert.equal(res.status, 201)
  const p = await json<{
    fabrics: Record<string, unknown>[]
    notions: Record<string, unknown>[]
    others: unknown[]
  }>(res)
  assert.deepEqual(p.fabrics[1], {
    fabricId: null,
    wanted: 'Forro de viscosa',
    use: '',
    neededMeters: 1.8,
    usedMeters: null,
    url: '',
    cover: null,
  })
  assert.deepEqual(p.notions[0], {
    notionId: null,
    wanted: 'Botones de 2 cm',
    neededAmount: 6,
    usedAmount: null,
    url: '',
    cover: null,
  })
  assert.deepEqual(p.others, [
    { name: 'Guata', amount: '1 m', price: 3500, url: '', cover: null },
  ])

  const bad = [
    { title: 'x', fabrics: [{ fabricId: null, wanted: '' }] },
    { title: 'x', notions: [{}] },
    { title: 'x', fabrics: [{ fabricId: 'f1', neededMeters: -1 }] },
    { title: 'x', others: [{ name: '' }] },
    { title: 'x', others: [{ name: 'a', price: -5 }] },
    { title: 'x', others: Array.from({ length: 31 }, () => ({ name: 'a' })) },
  ]
  for (const b of bad)
    assert.equal(
      (await send(`${base}/projects`, 'POST', b)).status,
      400,
      JSON.stringify(b),
    )
})

test('a project saved before materials existed reads with defaults', async () => {
  const dir = mkdtempSync(path.join(tmpdir(), 'costura-old-'))
  writeFileSync(
    path.join(dir, 'proyectos.json'),
    JSON.stringify({
      projects: [
        {
          id: 'old',
          title: 'Viejo',
          status: 'idea',
          description: '',
          photos: [],
          startedAt: '',
          deadline: '',
          finishedAt: '',
          tags: [],
          madeFor: [],
          patterns: [],
          fabrics: [{ fabricId: 'f1', use: '', usedMeters: 1, option: true }],
          notions: [{ notionId: 'n1', usedAmount: 2 }],
          createdAt: '2026-12-12',
          updatedAt: '2026-12-12',
        },
      ],
    }),
  )
  const old = await createProjectStore(dir).get('old')
  assert.deepEqual(old?.others, [])
  assert.deepEqual(old?.fabrics[0], {
    fabricId: 'f1',
    wanted: '',
    use: '',
    neededMeters: null,
    usedMeters: 1,
    url: '',
    cover: null,
  })
  assert.deepEqual(old?.notions[0], {
    notionId: 'n1',
    wanted: '',
    neededAmount: null,
    usedAmount: 2,
    url: '',
    cover: null,
  })
})
