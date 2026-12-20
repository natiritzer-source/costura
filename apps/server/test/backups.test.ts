import { test } from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, mkdtempSync, readdirSync, readFileSync } from 'node:fs'
import { mkdir, rm, writeFile } from 'node:fs/promises'
import { homedir, tmpdir } from 'node:os'
import path from 'node:path'
import type { AddressInfo } from 'node:net'
import { createBackups, toDelete } from '../src/backups/backups.ts'
import { createFabricStore } from '../src/fabrics/store.ts'
import { loadConfig } from '../src/config.ts'
import { createServer } from '../src/server.ts'

async function setup() {
  const root = mkdtempSync(path.join(tmpdir(), 'costura-copias-'))
  const dataDir = path.join(root, 'data')
  const dir = path.join(root, 'copias')
  await mkdir(path.join(dataDir, 'files'), { recursive: true })
  await writeFile(
    path.join(dataDir, 'telas.json'),
    '{"version":1,"fabrics":[{"id":"a","type":"lino","updatedAt":"1"}]}',
  )
  await writeFile(path.join(dataDir, 'files', 'x.webp'), 'foto')
  // Opening the store moves telas.json into costura.sqlite.
  const fabrics = createFabricStore(dataDir)
  let now = new Date(2026, 11, 14, 15, 30, 5)
  const backups = createBackups({ dataDir, dir, now: () => now })
  return { dataDir, dir, backups, fabrics, setNow: (d: Date) => (now = d) }
}

test('a copy has everything and works as the data folder', async () => {
  const { dir, backups } = await setup()
  await backups.run()
  assert.deepEqual(readdirSync(dir), ['2026-12-14_15-30-05'])
  const copy = path.join(dir, '2026-12-14_15-30-05')
  assert.ok(existsSync(path.join(copy, 'costura.sqlite')))
  assert.equal(readFileSync(path.join(copy, 'files', 'x.webp'), 'utf8'), 'foto')

  const server = createServer({ webDir: copy, dataDir: copy })
  await new Promise<void>((r) => server.listen(0, '127.0.0.1', r))
  const { port } = server.address() as AddressInfo
  const fabrics = (await (
    await fetch(`http://127.0.0.1:${port}/api/fabrics`)
  ).json()) as { type: string }[]
  server.close()
  assert.deepEqual(
    fabrics.map((f) => f.type),
    ['lino'],
  )
})

test('copies again only when data or photos changed', async () => {
  const { dataDir, dir, backups, fabrics, setNow } = await setup()
  await backups.run()
  setNow(new Date(2026, 11, 14, 16, 0, 0))
  await backups.run()
  assert.equal(readdirSync(dir).length, 1)
  await writeFile(path.join(dataDir, 'files', 'y.webp'), 'otra')
  await backups.run()
  assert.equal(readdirSync(dir).length, 2)
  setNow(new Date(2026, 11, 14, 17, 0, 0))
  const [fabric] = await fabrics.list()
  await fabrics.update(fabric.id, { ...fabric, color: 'rojo' })
  await backups.run()
  assert.equal(readdirSync(dir).length, 3)
  const status = await backups.status()
  assert.equal(status.count, 3)
  assert.equal(status.last, new Date(2026, 11, 14, 17, 0, 0).toISOString())
  assert.equal(status.error, null)
})

test('two runs at once make one copy', async () => {
  const { dir, backups } = await setup()
  await Promise.all([backups.run(), backups.run()])
  assert.equal(readdirSync(dir).length, 1)
})

test('missing data never becomes a copy, and the status says so', async () => {
  const { dataDir, dir, backups, setNow } = await setup()
  await backups.run()
  setNow(new Date(2026, 11, 14, 17, 0, 0))
  await rm(dataDir, { recursive: true })
  await backups.run()
  assert.equal(readdirSync(dir).length, 1)
  assert.match((await backups.status()).error ?? '', /No encuentro tus datos/)
})

test('nothing to copy yet is not an error', async () => {
  const root = mkdtempSync(path.join(tmpdir(), 'costura-copias-'))
  const dir = path.join(root, 'copias')
  const backups = createBackups({ dataDir: path.join(root, 'no'), dir })
  await backups.run()
  assert.equal(existsSync(dir), false)
  assert.deepEqual(await backups.status(), {
    dir,
    last: null,
    count: 0,
    error: null,
  })
})

test('an empty database is nothing to copy yet', async () => {
  const root = mkdtempSync(path.join(tmpdir(), 'costura-copias-'))
  const dataDir = path.join(root, 'data')
  const dir = path.join(root, 'copias')
  createFabricStore(dataDir) // what the server does on start
  const backups = createBackups({ dataDir, dir })
  await backups.run()
  assert.equal(existsSync(dir), false)
  assert.equal((await backups.status()).error, null)
})

test('keeps the latest 24, one a day for 30 days and one a month', () => {
  const name = (d: Date) =>
    `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}_${String(d.getHours()).padStart(2, '0')}-00-00`
  // Every hour for 100 days, up to 2026-12-14 15:00.
  const now = new Date(2026, 11, 14, 15)
  const names = Array.from({ length: 2400 }, (_, i) =>
    name(new Date(2026, 11, 14, 15 - i)),
  )
  const gone = new Set(toDelete(names, now))
  const kept = names.filter((n) => !gone.has(n))
  assert.deepEqual(kept.slice(0, 24), names.slice(0, 24))
  assert.ok(kept.includes('2026-12-01_23-00-00'))
  assert.ok(!kept.includes('2026-12-01_22-00-00'))
  assert.ok(kept.includes('2026-10-31_23-00-00'))
  assert.ok(!kept.includes('2026-10-30_23-00-00'))
  assert.ok(kept.length < 24 + 31 + 5)
  assert.deepEqual(toDelete(['2020-01-01_10-00-00'], now), [])
  assert.deepEqual(
    toDelete([...names, 'mis cosas'], now).includes('mis cosas'),
    false,
  )
})

test('the app shows the status and can copy now', async () => {
  const { dataDir, dir, backups } = await setup()
  const server = createServer({ webDir: dataDir, dataDir, backups })
  await new Promise<void>((r) => server.listen(0, '127.0.0.1', r))
  const url = `http://127.0.0.1:${(server.address() as AddressInfo).port}/api/backups`
  const before = (await (await fetch(url)).json()) as { count: number }
  const made = (await (await fetch(url, { method: 'POST' })).json()) as {
    count: number
    dir: string
  }
  server.close()
  assert.equal(before.count, 0)
  assert.equal(made.count, 1)
  assert.equal(made.dir, dir)
})

test('where copies go: your folder by default, next to DATA_DIR when it is set', () => {
  assert.equal(loadConfig({}).backupDir, path.join(homedir(), 'Costura-copias'))
  assert.equal(
    loadConfig({ DATA_DIR: '/x/datos' }).backupDir,
    '/x/datos-copias',
  )
  assert.equal(
    loadConfig({ DATA_DIR: '/x/datos', BACKUP_DIR: '/y' }).backupDir,
    '/y',
  )
})
