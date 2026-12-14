import { test, before, after } from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, mkdirSync, mkdtempSync } from 'node:fs'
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

const png = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
  'base64',
)
const upload = (body: Buffer, type = 'image/png') =>
  fetch(`${base}/files`, {
    method: 'POST',
    headers: { 'Content-Type': type },
    body,
  })
const uploadId = async () =>
  ((await (await upload(png)).json()) as { id: string }).id
const fileOnDisk = (id: string) => existsSync(path.join(dataDir, 'files', id))
const fabric = (photos: { full: string; thumb: string }[]) => ({
  type: 'lino',
  photos,
})
const sendJson = (url: string, method: string, body: unknown) =>
  fetch(url, {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })

test('saves and serves a photo', async () => {
  const res = await upload(png)
  assert.equal(res.status, 201)
  const { id } = (await res.json()) as { id: string }
  assert.match(id, /^[0-9a-f-]{36}\.png$/)
  const got = await fetch(`${base}/files/${id}`)
  assert.equal(got.status, 200)
  assert.equal(got.headers.get('content-type'), 'image/png')
  assert.match(got.headers.get('cache-control') ?? '', /immutable/)
  assert.deepEqual(Buffer.from(await got.arrayBuffer()), png)
})

test('rejects wrong type (415) and too big (413)', async () => {
  assert.equal((await upload(png, 'text/html')).status, 415)
  assert.equal(
    (await upload(Buffer.alloc(5 * 1024 * 1024 + 1), 'image/jpeg')).status,
    413,
  )
})

test('file ids cannot escape', async () => {
  for (const id of ['..%2Ftelas.json', 'nope.png', '..%2F..%2Fetc%2Fpasswd']) {
    assert.equal((await fetch(`${base}/files/${id}`)).status, 404, id)
  }
})

test('unused photos are deleted', async () => {
  const a = { full: await uploadId(), thumb: await uploadId() }
  const b = { full: await uploadId(), thumb: await uploadId() }
  const created = (await (
    await sendJson(`${base}/fabrics`, 'POST', fabric([a, b]))
  ).json()) as { id: string }
  // Another fabric keeps using photo b: it must survive.
  await sendJson(`${base}/fabrics`, 'POST', fabric([b]))
  assert.equal(
    (await sendJson(`${base}/fabrics/${created.id}`, 'PUT', fabric([b])))
      .status,
    200,
  )
  assert.equal(fileOnDisk(a.full), false)
  assert.equal(fileOnDisk(a.thumb), false)
  assert.equal(fileOnDisk(b.full), true)
  assert.equal(
    (await fetch(`${base}/fabrics/${created.id}`, { method: 'DELETE' })).status,
    204,
  )
  assert.equal(fileOnDisk(b.full), true)
})

test('a cropped photo keeps the whole one until it is removed', async () => {
  const photo = {
    full: await uploadId(),
    thumb: await uploadId(),
    original: await uploadId(),
  }
  const created = (await (
    await sendJson(`${base}/fabrics`, 'POST', fabric([photo]))
  ).json()) as { id: string; photos: unknown[] }
  assert.deepEqual(created.photos, [photo])
  assert.equal(fileOnDisk(photo.original), true)
  const bad = { ...photo, original: '../telas.json' }
  assert.equal(
    (await sendJson(`${base}/fabrics`, 'POST', fabric([bad]))).status,
    400,
  )
  await fetch(`${base}/fabrics/${created.id}`, { method: 'DELETE' })
  assert.equal(fileOnDisk(photo.original), false)
})

test('a file that cannot be read does not bring the server down', async () => {
  // A folder with a valid file name: it exists, but reading it fails.
  const id = '00000000-0000-4000-8000-000000000000.png'
  mkdirSync(path.join(dataDir, 'files', id), { recursive: true })
  const res = await fetch(`${base}/files/${id}`).catch(() => null)
  if (res) await res.arrayBuffer().catch(() => null)
  assert.equal((await fetch(`${base}/health`)).status, 200)
})
