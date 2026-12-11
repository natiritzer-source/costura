import { test, before, after } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, mkdirSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import type { AddressInfo } from 'node:net'
import { createServer } from '../src/server.ts'
import { loadConfig } from '../src/config.ts'

const webDir = mkdtempSync(path.join(tmpdir(), 'costura-web-'))
writeFileSync(
  path.join(webDir, 'index.html'),
  '<!doctype html><title>app</title>',
)
mkdirSync(path.join(webDir, 'assets'))
writeFileSync(path.join(webDir, 'assets', 'app-123.js'), 'console.log(1)')
writeFileSync(path.join(webDir, '.secret'), 'no')

const server = createServer({
  webDir,
  dataDir: mkdtempSync(path.join(tmpdir(), 'costura-data-')),
})
let base = ''
before(async () => {
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve))
  base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`
})
after(() => server.close())

test('GET /api/health answers ok', async () => {
  const res = await fetch(base + '/api/health')
  assert.equal(res.status, 200)
  const body = (await res.json()) as { status: string; version: string }
  assert.equal(body.status, 'ok')
  assert.match(body.version, /^\d+\.\d+\.\d+/)
})

test('unknown API routes and wrong methods answer JSON errors', async () => {
  assert.equal((await fetch(base + '/api/nope')).status, 404)
  const res = await fetch(base + '/api/health', { method: 'POST' })
  assert.equal(res.status, 405)
  assert.equal(res.headers.get('allow'), 'GET')
})

test('app routes get index.html, hashed assets are cached forever', async () => {
  const page = await fetch(base + '/some/route')
  assert.equal(page.status, 200)
  assert.match(await page.text(), /<title>app<\/title>/)
  const asset = await fetch(base + '/assets/app-123.js')
  assert.equal(asset.status, 200)
  assert.match(asset.headers.get('cache-control') ?? '', /immutable/)
})

test('missing files, dotfiles and paths outside the build are not served', async () => {
  assert.equal((await fetch(base + '/assets/missing.js')).status, 404)
  assert.equal((await fetch(base + '/.secret')).status, 404)
  assert.equal((await fetch(base + '/..%2f..%2fetc%2fpasswd.txt')).status, 404)
})

test('healthz answers for load balancers and Docker', async () => {
  const res = await fetch(base + '/healthz')
  assert.equal(res.status, 200)
})

test('config defaults to this machine only', () => {
  const config = loadConfig({})
  assert.equal(config.host, '127.0.0.1')
  assert.equal(config.port, 4300)
  assert.throws(() => loadConfig({ PORT: 'abc' }))
})
