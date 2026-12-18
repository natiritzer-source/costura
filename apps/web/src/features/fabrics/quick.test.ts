import { test } from 'node:test'
import assert from 'node:assert/strict'
import { quickFabric } from './quick.ts'

test('a quick fabric keeps name, type and size, with the ease suggested', () => {
  const f = quickFabric({
    name: ' Lino crudo ',
    type: 'lino',
    meters: 2,
    widthCm: 150,
  })
  assert.equal(f.name, 'Lino crudo')
  assert.equal(f.type, 'lino')
  assert.equal(f.meters, 2)
  assert.equal(f.widthCm, 150)
  assert.equal(f.ease?.source, 'suggested')
  assert.deepEqual(f.log, [])
})

test('a quick fabric with only a name has no ease', () => {
  const f = quickFabric({
    name: 'Seda verde',
    type: '',
    meters: null,
    widthCm: null,
  })
  assert.equal(f.meters, null)
  assert.equal(f.ease, null)
})
