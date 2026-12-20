import { test, before, after } from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import type { AddressInfo } from 'node:net'
import { splitLink } from '../src/projects/model.ts'
import { openDatabase } from '../src/store/database.ts'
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
const upload = (body: Buffer, type = 'application/pdf') =>
  fetch(`${base}/files`, {
    method: 'POST',
    headers: { 'Content-Type': type },
    body,
  })
const pdf = Buffer.from('%PDF-1.4\n%%EOF')
const uploadId = async () =>
  ((await (await upload(pdf)).json()) as { id: string }).id
const onDisk = (id: string) => existsSync(path.join(dataDir, 'files', id))
type Pattern = { name: string; url: string; files: unknown[] }
type Project = { id: string; title: string; patterns: Pattern[] }
const create = async (body: unknown) =>
  (await (await send(`${base}/projects`, 'POST', body)).json()) as Project

test('a PDF is saved and served to be seen in the page', async () => {
  const res = await upload(pdf)
  assert.equal(res.status, 201)
  const { id } = (await res.json()) as { id: string }
  assert.match(id, /\.pdf$/)
  const got = await fetch(`${base}/files/${id}`)
  assert.equal(got.headers.get('content-type'), 'application/pdf')
  assert.deepEqual(Buffer.from(await got.arrayBuffer()), pdf)
})

test('a PDF can be bigger than a photo, and has to be one', async () => {
  const big = Buffer.concat([pdf, Buffer.alloc(6 * 1024 * 1024)])
  assert.equal((await upload(big)).status, 201)
  assert.equal((await upload(Buffer.from('<html>'))).status, 415)
  assert.equal((await upload(big, 'image/png')).status, 413)
})

test('a pattern keeps its link and documents; they go with it', async () => {
  const file = { id: await uploadId(), name: 'Moldes.pdf' }
  const other = { id: await uploadId(), name: 'Instrucciones.pdf' }
  const pattern = {
    name: 'Bata',
    url: 'https://example.com/bata',
    files: [file, other],
  }
  const p = await create({ title: 'Bata', patterns: [pattern] })
  assert.deepEqual(p.patterns[0].files, [file, other])
  assert.equal(p.patterns[0].url, pattern.url)
  // A copy of the project uses the same document: it stays while one needs it.
  const copy = await create({
    title: 'Copia',
    patterns: [{ ...pattern, files: [file] }],
  })
  await send(`${base}/projects/${p.id}`, 'PUT', { title: 'Bata', patterns: [] })
  assert.equal(onDisk(other.id), false)
  assert.equal(onDisk(file.id), true)
  await send(`${base}/projects/${copy.id}`, 'DELETE')
  assert.equal(onDisk(file.id), false)
})

test('a pattern keeps the picture of its link, and it goes with it', async () => {
  const png = await upload(Buffer.from('png'), 'image/png')
  const cover = ((await png.json()) as { id: string }).id
  const pattern = { name: 'Bata', url: 'https://example.com/bata', cover }
  const p = await create({ title: 'Bata', patterns: [pattern] })
  const saved = p.patterns[0] as Pattern & { cover: string | null }
  assert.equal(saved.cover, cover)
  await send(`${base}/projects/${p.id}`, 'PUT', {
    title: 'Bata',
    patterns: [{ ...pattern, cover: '' }],
  })
  assert.equal(onDisk(cover), false)
  await send(`${base}/projects/${p.id}`, 'DELETE')
})

test('what is still to buy keeps its picture and link, and they go with it', async () => {
  const cover = async () =>
    (
      (await (await upload(Buffer.from('png'), 'image/png')).json()) as {
        id: string
      }
    ).id
  const url = 'https://example.com/algo'
  const body = {
    title: 'Compras',
    fabrics: [{ fabricId: null, wanted: 'Forro', url, cover: await cover() }],
    notions: [{ notionId: null, wanted: 'Cierre', url, cover: await cover() }],
    others: [{ name: 'Guata', url, cover: await cover() }],
  }
  const p = (await create(body)) as unknown as typeof body & { id: string }
  const covers = [p.fabrics[0], p.notions[0], p.others[0]].map((r) => {
    assert.equal(r.url, url)
    return r.cover
  })
  assert.deepEqual(covers.map(onDisk), [true, true, true])
  await send(`${base}/projects/${p.id}`, 'PUT', { ...body, others: [] })
  assert.deepEqual(covers.map(onDisk), [true, true, false])
  await send(`${base}/projects/${p.id}`, 'DELETE')
  assert.deepEqual(covers.map(onDisk), [false, false, false])
})

test('refuses a bad link, a bad file, and a PDF as a photo', async () => {
  const id = await uploadId()
  const bad = [
    { patterns: [{ name: 'x', url: 'javascript:alert(1)' }] },
    { patterns: [{ name: 'x', files: [{ id: '../telas.json', name: 'a' }] }] },
    { patterns: [{ name: 'x', files: Array(6).fill({ id, name: 'a' }) }] },
    { photos: [{ full: id, thumb: id }] },
    { patterns: [{ name: 'x', cover: id }] },
    { others: [{ name: 'x', url: 'javascript:alert(1)' }] },
    { fabrics: [{ wanted: 'x', cover: '../telas.json' }] },
  ]
  for (const body of bad)
    assert.equal(
      (await send(`${base}/projects`, 'POST', { title: 'x', ...body })).status,
      400,
      JSON.stringify(body),
    )
})

test('a link typed as the name becomes the link, also in what was saved before', async () => {
  const url =
    'https://blog.example.com/rubellite-robe-and-shorts-set-free-sewing-pattern/'
  assert.deepEqual(splitLink(` ${url} `), {
    name: 'Rubellite robe and shorts set free sewing pattern',
    url,
  })
  assert.deepEqual(splitLink('https://www.example.com/'), {
    name: 'example.com',
    url: 'https://www.example.com/',
  })
  assert.deepEqual(splitLink('https://example.com/a/moldes_bata.pdf?x=1'), {
    name: 'Moldes bata',
    url: 'https://example.com/a/moldes_bata.pdf?x=1',
  })
  assert.deepEqual(splitLink('Wiksten Shift'), {
    name: 'Wiksten Shift',
    url: '',
  })
  // Saved before patterns had a link (the server is already running).
  openDatabase(dataDir)
    .prepare(
      "INSERT INTO proyectos (id, created_at, updated_at, data) VALUES ('old', '1', '1', ?)",
    )
    .run(
      JSON.stringify({
        id: 'old',
        title: 'Vieja',
        updatedAt: '1',
        fabrics: [],
        notions: [],
        patterns: [
          { name: url, size: 'M', notes: 'n' },
          { name: 'Otro', size: '', notes: '' },
        ],
      }),
    )
  const old = (await (await fetch(`${base}/projects/old`)).json()) as Project
  assert.deepEqual(old.patterns, [
    {
      name: 'Rubellite robe and shorts set free sewing pattern',
      url,
      size: 'M',
      notes: 'n',
      cover: null,
      files: [],
    },
    { name: 'Otro', url: '', size: '', notes: '', cover: null, files: [] },
  ])
})
