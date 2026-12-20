import { test } from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { createCollectionStore } from '../src/store/collection.ts'
import { databaseFile } from '../src/store/database.ts'

type Item = {
  id: string
  createdAt: string
  updatedAt: string
  type: string
  meters: number
}

const folder = () => mkdtempSync(path.join(tmpdir(), 'costura-sqlite-'))
const open = (dir: string) =>
  createCollectionStore<Item>(dir, 'telas.json', 'fabrics', { meters: 1 })

const seed = (dir: string, raw: string) =>
  writeFileSync(path.join(dir, 'telas.json'), raw)

const old = JSON.stringify({
  version: 1,
  fabrics: [
    { id: 'a', type: 'lino', createdAt: '1', updatedAt: '1' },
    { id: 'b', type: 'seda', createdAt: '2', updatedAt: '2', meters: 3 },
  ],
})

test('imports the .json once and keeps it', async () => {
  const dir = folder()
  seed(dir, old)
  assert.deepEqual(
    (await open(dir).list()).map((f) => [f.id, f.meters]),
    [
      ['b', 3],
      ['a', 1],
    ],
  )
  // Restarting with the .json still there does not duplicate anything.
  assert.equal((await open(dir).list()).length, 2)
  assert.equal(readFileSync(path.join(dir, 'telas.json'), 'utf8'), old)
  assert.ok(existsSync(databaseFile(dir)))
})

test('after deleting everything, a restart does not bring the .json back', async () => {
  const dir = folder()
  seed(dir, old)
  const store = open(dir)
  await store.remove('a')
  await store.remove('b')
  assert.deepEqual(await open(dir).list(), [])
})

test('a damaged .json stops with its name and imports nothing', async () => {
  const dir = folder()
  seed(dir, '{"fabrics":[')
  assert.throws(() => open(dir), /telas\.json/)
  seed(
    dir,
    '{"fabrics":[{"id":"a","createdAt":"1","updatedAt":"1"},{"id":"a"}]}',
  )
  assert.throws(() => open(dir), /telas\.json/)
  seed(dir, '{"fabrics":[]}')
  assert.deepEqual(await open(dir).list(), [])
})

test('create, update and remove persist, and two stores share them', async () => {
  const dir = folder()
  const one = open(dir)
  const two = open(dir)
  const made = await one.create({ type: 'lino', meters: 2 })
  assert.equal((await two.get(made.id))?.type, 'lino')
  const changed = await two.update(made.id, { type: 'lana', meters: 5 })
  assert.equal(changed?.createdAt, made.createdAt)
  assert.equal((await one.get(made.id))?.meters, 5)
  assert.equal(await one.update('nope', { type: 'x', meters: 1 }), undefined)
  assert.equal(await one.remove(made.id), true)
  assert.equal(await two.remove(made.id), false)
  assert.deepEqual(await open(dir).list(), [])
})
