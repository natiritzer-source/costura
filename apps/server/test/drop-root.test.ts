import { test } from 'node:test'
import assert from 'node:assert/strict'
import { dropRoot, ownerFromEnv } from '../src/drop-root.ts'

test('PUID and PGID default to Unraid nobody:users', () => {
  assert.deepEqual(ownerFromEnv({}), { uid: 99, gid: 100 })
  assert.deepEqual(ownerFromEnv({ PUID: '1000', PGID: '1000' }), {
    uid: 1000,
    gid: 1000,
  })
})

test('PUID and PGID must be numbers', () => {
  assert.throws(() => ownerFromEnv({ PUID: 'nobody' }), /PUID and PGID/)
})

test(
  'outside Docker (not root) nothing changes',
  { skip: process.getuid?.() === 0 },
  () => {
    assert.equal(
      dropRoot(['/nonexistent-costura'], { uid: 99, gid: 100 }),
      null,
    )
  },
)
