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

test('a project keeps its own link', async () => {
  const p = await json<Project>(
    send(`${base}/projects`, 'POST', { title: 'Caja' }),
  )
  assert.equal(p.url, '')
  const url = 'https://makerworld.com/es/models/123'
  const updated = await json<Project>(
    send(`${base}/projects/${p.id}`, 'PUT', { title: 'Caja', url }),
  )
  assert.equal(updated.url, url)
  const bad = await send(`${base}/projects/${p.id}`, 'PUT', {
    title: 'Caja',
    url: 'javascript:alert(1)',
  })
  assert.equal(bad.status, 400)
  await send(`${base}/projects/${p.id}`, 'DELETE')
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
    wishId: null,
    wanted: 'Forro de viscosa',
    use: '',
    neededMeters: 1.8,
    usedMeters: null,
    url: '',
    cover: null,
  })
  assert.deepEqual(p.notions[0], {
    notionId: null,
    wishId: null,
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
    wishId: null,
    wanted: '',
    use: '',
    neededMeters: null,
    usedMeters: 1,
    url: '',
    cover: null,
  })
  assert.deepEqual(old?.notions[0], {
    notionId: 'n1',
    wishId: null,
    wanted: '',
    neededAmount: null,
    usedAmount: 2,
    url: '',
    cover: null,
  })
})

test('the journal keeps text and pictures, and is checked', async () => {
  const uploaded = async () => {
    const res = await fetch(`${base}/files`, {
      method: 'POST',
      headers: { 'Content-Type': 'image/png' },
      // Only its first bytes are looked at.
      body: Buffer.from([
        0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0,
      ]),
    })
    return (await json<{ id: string }>(res)).id
  }
  const photo = { full: await uploaded(), thumb: await uploaded() }
  const journal = [
    { id: 'd1', date: '2026-12-28', text: 'Prelavar.\nDos veces.', photos: [] },
    { id: 'd2', date: '2026-12-29', text: '', photos: [photo] },
  ]
  const p = await json<Project>(
    send(`${base}/projects`, 'POST', { title: 'Con diario', journal }),
  )
  assert.deepEqual(p.journal, journal)
  const none = await json<Project>(
    send(`${base}/projects`, 'POST', { title: 'Sin diario' }),
  )
  assert.deepEqual(none.journal, [])
  for (const bad of [
    { text: '' },
    { date: '' },
    { date: 'ayer' },
    { photos: [{ full: '../x', thumb: 'y' }] },
    { text: 'a'.repeat(5001) },
  ]) {
    const res = await send(`${base}/projects`, 'POST', {
      title: 'Mal',
      journal: [{ ...journal[0], ...bad }],
    })
    assert.equal(res.status, 400, JSON.stringify(bad).slice(0, 60))
  }

  // Its pictures stay while they are used, and go with the entry.
  const has = async () => (await fetch(`${base}/files/${photo.full}`)).status
  const put = (body: object) => send(`${base}/projects/${p.id}`, 'PUT', body)
  assert.equal((await put({ title: 'Otro título', journal })).status, 200)
  assert.equal(await has(), 200)
  assert.equal(
    (await put({ title: 'Otro título', journal: [journal[0]] })).status,
    200,
  )
  assert.equal(await has(), 404)
})

test('tasks and purchases are kept and checked', async () => {
  const tasks = [{ id: 't1', text: 'Prelavar la tela', done: true }]
  const purchases = [
    {
      id: 'c1',
      text: 'Lino azul',
      done: false,
      price: 12000,
      kind: 'fabric',
      itemId: 'f-1',
      meters: 1.5,
      url: 'https://www.telas.com/lino-azul',
    },
  ]
  const p = await json<Project>(
    send(`${base}/projects`, 'POST', { title: 'Vestido', tasks, purchases }),
  )
  assert.deepEqual(p.tasks, tasks)
  assert.deepEqual(p.purchases, purchases)
  assert.equal(p.collectionId, null)
  const task = tasks[0]
  const purchase = purchases[0]
  for (const bad of [
    { tasks: [{ ...task, text: '' }] },
    { tasks: [{ ...task, done: 'sí' }] },
    { tasks: [{ ...task, id: '' }] },
    { tasks: Array.from({ length: 101 }, (_, i) => ({ ...task, id: `${i}` })) },
    { purchases: [{ ...purchase, kind: 'comida' }] },
    { purchases: [{ ...purchase, price: -1 }] },
    { purchases: [{ ...purchase, meters: 'mucho' }] },
  ]) {
    const res = await send(`${base}/projects`, 'POST', {
      title: 'Malo',
      ...bad,
    })
    assert.equal(res.status, 400, JSON.stringify(bad).slice(0, 80))
  }
})

test('task templates: create, rename, list, delete and export', async () => {
  const res = await send(`${base}/task-templates`, 'POST', {
    name: 'Vestido',
    tasks: [' Prelavar ', '', 'Cortar'],
  })
  assert.equal(res.status, 201)
  const t = await json<{ id: string; tasks: string[] }>(res)
  assert.deepEqual(t.tasks, ['Prelavar', 'Cortar'])
  const renamed = await json<{ name: string }>(
    send(`${base}/task-templates/${t.id}`, 'PUT', {
      name: 'Vestido largo',
      tasks: t.tasks,
    }),
  )
  assert.equal(renamed.name, 'Vestido largo')
  const exported = await json<{ taskTemplates: unknown[] }>(
    fetch(`${base}/export`),
  )
  assert.equal(exported.taskTemplates.length, 1)
  for (const bad of [
    { name: '', tasks: ['a'] },
    { name: 'Nada', tasks: [] },
    { name: 'Malo', tasks: 'a' },
  ])
    assert.equal(
      (await send(`${base}/task-templates`, 'POST', bad)).status,
      400,
    )
  assert.equal(
    (await send(`${base}/task-templates/${t.id}`, 'DELETE')).status,
    204,
  )
})

test('collections: projects move into one, and stay when it is deleted', async () => {
  const res = await send(`${base}/collections`, 'POST', { name: 'Verano' })
  assert.equal(res.status, 201)
  const summer = await json<{ id: string; order: number; hidden: boolean }>(res)
  assert.deepEqual([summer.order, summer.hidden], [0, false])
  const p = await json<Project>(
    send(`${base}/projects`, 'POST', {
      title: 'Short',
      collectionId: summer.id,
    }),
  )
  assert.equal(p.collectionId, summer.id)
  assert.equal(
    (
      await send(`${base}/projects`, 'POST', {
        title: 'Malo',
        collectionId: 'no-existe',
      })
    ).status,
    400,
  )
  for (const bad of [{ name: '' }, { name: 'X', hidden: 'sí' }])
    assert.equal((await send(`${base}/collections`, 'POST', bad)).status, 400)
  const exported = await json<{ collections: unknown[] }>(
    fetch(`${base}/export`),
  )
  assert.equal(exported.collections.length, 1)

  assert.equal(
    (await send(`${base}/collections/${summer.id}`, 'DELETE')).status,
    204,
  )
  const after = await json<Project>(fetch(`${base}/projects/${p.id}`))
  assert.equal(after.collectionId, null)
  assert.equal(after.title, 'Short')
})

test('loose tasks and purchases: kept, checked and exported', async () => {
  const res = await send(`${base}/loose`, 'POST', {
    list: 'purchase',
    text: 'Agujas',
    price: 900,
    kind: 'notion',
  })
  assert.equal(res.status, 201)
  const item = await json<Record<string, unknown> & { id: string }>(res)
  assert.deepEqual(
    [item.list, item.text, item.done, item.price, item.kind, item.itemId],
    ['purchase', 'Agujas', false, 900, 'notion', null],
  )
  const done = await json<{ done: boolean }>(
    send(`${base}/loose/${item.id}`, 'PUT', { ...item, done: true }),
  )
  assert.equal(done.done, true)
  for (const bad of [
    { list: 'otra', text: 'x' },
    { list: 'task', text: '' },
    { list: 'task', text: 'x', done: 'sí' },
  ])
    assert.equal((await send(`${base}/loose`, 'POST', bad)).status, 400)
  const exported = await json<{ loose: unknown[] }>(fetch(`${base}/export`))
  assert.equal(exported.loose.length, 1)
  assert.equal((await send(`${base}/loose/${item.id}`, 'DELETE')).status, 204)
})

test('3D projects: models with files, pieces, filaments and printing', async () => {
  const upload = async (type: string, body: Uint8Array) =>
    fetch(`${base}/files`, {
      method: 'POST',
      headers: { 'Content-Type': type },
      body,
    })
  const stl = await json<{ id: string }>(
    upload('model/stl', new TextEncoder().encode('solid caja\nendsolid caja')),
  )
  assert.match(stl.id, /\.stl$/)
  const threeMf = await upload('model/3mf', new Uint8Array([80, 75, 3, 4]))
  assert.equal(threeMf.status, 201)
  const notZip = await upload('model/3mf', new Uint8Array([1, 2, 3]))
  assert.equal(notZip.status, 415)

  const spool = await json<{ id: string }>(
    send(`${base}/filaments`, 'POST', { material: 'pla', grams: 1000 }),
  )
  const res = await send(`${base}/projects`, 'POST', {
    title: 'Organizador',
    craft: 'print3d',
    models: [
      {
        name: 'Caja',
        url: 'https://makerworld.com/x',
        cover: null,
        files: [{ id: stl.id, name: 'caja.stl' }],
      },
    ],
    pieces: [{ id: 'p1', name: 'Tapa', quantity: 2, state: 'printed' }],
    filaments: [
      { filamentId: spool.id, use: 'Todo', neededGrams: 120, usedGrams: 80 },
      { filamentId: null, wanted: 'PETG negro', neededGrams: 50 },
    ],
    printer: 'Bambu Lab X1',
    printSettings: 'Capa 0,2 · relleno 15 %',
    printHours: 3.5,
  })
  assert.equal(res.status, 201)
  const p = await json<Project>(res)
  assert.equal(p.craft, 'print3d')
  assert.equal((p.filaments as unknown[]).length, 2)
  assert.equal(p.printHours, 3.5)
  // The model file is kept while the project uses it.
  assert.equal((await fetch(`${base}/files/${stl.id}`)).status, 200)
  await send(`${base}/projects/${p.id}`, 'DELETE')
  assert.equal((await fetch(`${base}/files/${stl.id}`)).status, 404)

  const sewing = await json<Project>(
    send(`${base}/projects`, 'POST', { title: 'Falda' }),
  )
  assert.equal(sewing.craft, 'sewing')
  assert.deepEqual(
    [sewing.models, sewing.pieces, sewing.filaments],
    [[], [], []],
  )
  for (const [body, message] of [
    [{ craft: 'pintura' }, /^Tipo de proyecto/],
    [{ pieces: [{ id: 'a', name: 'Tapa', quantity: 0 }] }, /^Cantidad/],
    [
      { pieces: [{ id: 'a', name: 'Tapa', quantity: 1, state: 'x' }] },
      /^Estado de la pieza/,
    ],
    [{ filaments: [{ filamentId: null, wanted: '' }] }, /^Filamento/],
    [
      { models: [{ name: 'X', files: [{ id: 'a.exe', name: 'a' }] }] },
      /^Documento/,
    ],
  ] as [Record<string, unknown>, RegExp][]) {
    const bad = await send(`${base}/projects`, 'POST', { title: 'X', ...body })
    assert.equal(bad.status, 400, JSON.stringify(body))
    assert.match((await json<{ error: string }>(bad)).error, message)
  }
})
