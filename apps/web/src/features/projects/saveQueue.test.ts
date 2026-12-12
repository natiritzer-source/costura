import { test } from 'node:test'
import assert from 'node:assert/strict'
import { saveQueue } from './saveQueue.ts'

type Item = { used: number | null; needed: number | null }

test('changes saved one right after another all survive', async () => {
  const stored: Item[] = []
  const persist = async (next: Item) => {
    await new Promise((r) => setTimeout(r, 10))
    stored.push(next)
    return next
  }
  const queue = saveQueue<Item>({ used: null, needed: 2.5 }, persist)
  queue.save(() => ({ used: 1 }))
  const last = queue.save(() => ({ needed: 2 }))
  assert.deepEqual(await last, { used: 1, needed: 2 })
  assert.deepEqual(stored.at(-1), { used: 1, needed: 2 })
})

test('a failed save does not block the next one', async () => {
  let fail = true
  const queue = saveQueue<Item>({ used: null, needed: null }, async (next) => {
    if (fail) {
      fail = false
      throw new Error('sin conexión')
    }
    return next
  })
  await assert.rejects(
    queue.save(() => ({ used: 1 })),
    /sin conexión/,
  )
  assert.deepEqual(await queue.save((p) => ({ needed: (p.needed ?? 0) + 1 })), {
    used: null,
    needed: 1,
  })
})
