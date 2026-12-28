import { test, before, after } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import type { AddressInfo } from 'node:net'
import { createServer } from '../src/server.ts'
import { REFUSED, ReadError, type PageReader } from '../src/import/read-page.ts'

// A fake reader: the tests never touch the network.
const asked: { url: string; accept: string }[] = []
const readPage: PageReader = async (url, { accept }) => {
  asked.push({ url, accept })
  if (url.includes('privada'))
    throw new ReadError(
      'Ese link apunta a tu computadora o a tu red, y no se puede leer.',
      400,
    )
  if (url.includes('bloqueada')) throw new ReadError(REFUSED)
  if (url.includes('noexiste'))
    throw new ReadError('Esa página no existe en la tienda (error 404).')
  if (url.includes('caida'))
    throw new ReadError('La tienda tardó demasiado en responder.', 504)
  if (url.endsWith('.svg'))
    return { url, type: 'image/svg+xml', body: Buffer.from('<svg/>') }
  if (url.includes('muro'))
    return {
      url,
      type: 'text/html',
      body: Buffer.from('<html><head><title>Tienda</title></head></html>'),
    }
  if (accept === 'image')
    return { url, type: 'image/png', body: Buffer.from('png-bytes') }
  return {
    url: url.replace('http:', 'https:'),
    type: 'text/html',
    body: Buffer.from(
      '<html><head><meta charset="utf-8"><meta property="og:title" content="Popelina rayada"><meta property="og:image" content="/f.jpg"><meta property="product:price:amount" content="9.5"></head><body><table><tr><th>Ancho</th><td>150 cm</td></tr></table></body></html>',
    ),
  }
}
const server = createServer({
  webDir: mkdtempSync(path.join(tmpdir(), 'costura-web-')),
  dataDir: mkdtempSync(path.join(tmpdir(), 'costura-data-')),
  readPage,
})
let base = ''
before(async () => {
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve))
  base = `http://127.0.0.1:${(server.address() as AddressInfo).port}/api`
})
after(() => server.close())

const post = (what: string, body: unknown) =>
  fetch(`${base}/import/${what}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })

test('importing a fabric reads the page and answers what it found', async () => {
  const res = await post('fabric', { url: 'http://www.tienda.com.ar/popelina' })
  assert.equal(res.status, 200)
  const body = (await res.json()) as {
    site: string
    fabric: Record<string, unknown>
  }
  assert.equal(body.site, 'tienda.com.ar')
  assert.equal(body.fabric.name, 'Popelina rayada')
  assert.equal(body.fabric.type, 'popelina')
  assert.equal(body.fabric.price, 9.5)
  assert.equal(body.fabric.widthCm, 150)
  // The address after redirects is the one kept.
  assert.equal(body.fabric.storeUrl, 'https://www.tienda.com.ar/popelina')
  assert.equal(body.fabric.imageUrl, 'https://www.tienda.com.ar/f.jpg')
  assert.equal(body.fabric.store, 'Tienda')
})

test('a missing link, a refused link and a slow store answer with a message', async () => {
  for (const body of [{}, { url: '' }, { url: 42 }]) {
    const res = await post('fabric', body)
    assert.equal(res.status, 400)
    assert.match(((await res.json()) as { error: string }).error, /link/)
  }
  const refused = await post('fabric', { url: 'http://privada.test/' })
  assert.equal(refused.status, 400)
  assert.match(
    ((await refused.json()) as { error: string }).error,
    /tu computadora/,
  )
  const slow = await post('fabric', { url: 'http://caida.com/' })
  assert.equal(slow.status, 504)
})

test('the photo comes back as bytes, read as an image', async () => {
  const before = asked.length
  const res = await post('image', { url: 'https://cdn.tienda.com/f.png' })
  assert.equal(res.status, 200)
  assert.equal(res.headers.get('content-type'), 'image/png')
  assert.equal(Buffer.from(await res.arrayBuffer()).toString(), 'png-bytes')
  assert.deepEqual(asked.slice(before), [
    { url: 'https://cdn.tienda.com/f.png', accept: 'image' },
  ])
})

test('a photo that is not JPG, PNG or WebP is refused', async () => {
  const res = await post('image', { url: 'https://cdn.tienda.com/logo.svg' })
  assert.equal(res.status, 415)
})

test('the picture of a page: its address, or nothing if it cannot be read', async () => {
  const cover = async (url: string) => {
    const res = await post('cover', { url })
    return [res.status, ((await res.json()) as { imageUrl?: string }).imageUrl]
  }
  assert.deepEqual(await cover('https://www.tienda.com.ar/patron'), [
    200,
    'https://www.tienda.com.ar/f.jpg',
  ])
  assert.deepEqual(await cover('http://privada.test/'), [200, ''])
  // It may work another day.
  assert.deepEqual(await cover('http://caida.com/'), [504, undefined])
})

test('import a filament: the page is read and what it says comes back', async () => {
  const res = await fetch(`${base}/import/filament`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ url: 'http://tienda.com/pla' }),
  })
  assert.equal(res.status, 200)
  const body = (await res.json()) as {
    site: string
    filament: { name: string; storeUrl: string }
  }
  assert.equal(body.site, 'tienda.com')
  assert.equal(body.filament.storeUrl, 'https://tienda.com/pla')
  const bad = await fetch(`${base}/import/filament`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ url: 'http://privada.local/x' }),
  })
  assert.equal(bad.status, 400)
})

test('import a project: title, picture and description of its page', async () => {
  const res = await post('project', { url: 'http://patrones.com/bata' })
  assert.equal(res.status, 200)
  const body = (await res.json()) as {
    site: string
    page: { title: string; imageUrl: string; description: string }
  }
  assert.equal(body.site, 'patrones.com')
  assert.equal(body.page.title, 'Popelina rayada')
  assert.equal(body.page.imageUrl, 'https://patrones.com/f.jpg')
  const blocked = await post('project', { url: 'http://bloqueada.com/x' })
  assert.equal(blocked.status, 422)
  assert.equal(
    ((await blocked.json()) as { error: string }).error,
    'Esta página no deja que Costura la lea.',
  )
  assert.equal(
    (await post('project', { url: 'http://privada.local/x' })).status,
    400,
  )
})

test('yarns and notions are read too, and an empty shop page is refused', async () => {
  for (const what of ['yarn', 'notion']) {
    const res = await post(what, { url: 'https://www.tienda.com.ar/producto' })
    assert.equal(res.status, 200)
    const body = (await res.json()) as Record<string, Record<string, unknown>>
    assert.equal(body.site, 'tienda.com.ar')
    assert.equal(body[what].name, 'Popelina rayada')
    assert.equal(body[what].price, 9.5)
    assert.equal(body[what].imageUrl, 'https://www.tienda.com.ar/f.jpg')
  }
  const wall = await post('yarn', { url: 'https://www.tienda.com.ar/muro' })
  assert.equal(wall.status, 422)
  assert.deepEqual(await wall.json(), { error: REFUSED })
})
