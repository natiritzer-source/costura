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

type Export = {
  app: string
  version: number
  exportedAt: string
  fabrics: unknown[]
  notions: unknown[]
}

test('export with no data is a valid empty file', async () => {
  const res = await fetch(`${base}/export`)
  assert.equal(res.status, 200)
  assert.match(
    res.headers.get('content-disposition') ?? '',
    /^attachment; filename="costura-\d{4}-\d{2}-\d{2}\.json"$/,
  )
  const body = (await res.json()) as Export
  assert.equal(body.app, 'costura')
  assert.equal(body.version, 1)
  assert.ok(!Number.isNaN(Date.parse(body.exportedAt)))
  assert.deepEqual(body.fabrics, [])
  assert.deepEqual(body.notions, [])
})

test('export has fabrics and notions', async () => {
  const post = (url: string, b: unknown) =>
    fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(b),
    })
  await post(`${base}/fabrics`, { type: 'lino' })
  await post(`${base}/notions`, { category: 'button', quantity: 4 })
  const body = (await (await fetch(`${base}/export`)).json()) as Export
  assert.equal(body.fabrics.length, 1)
  assert.equal(body.notions.length, 1)
})
