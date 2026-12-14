import { test } from 'node:test'
import assert from 'node:assert/strict'
import { START, angleOf, fit, scaleOf, type Placement } from './crop.ts'

const RATIO = 4 / 3
const wide = { width: 1600, height: 900 }
const near = (a: number, b: number) =>
  assert.ok(Math.abs(a - b) < 1e-9, `${a} ≠ ${b}`)

// Every corner of the frame has photo under it.
function fills(p: Placement, size: typeof wide) {
  const a = (angleOf(p) * Math.PI) / 180
  const s = scaleOf(p, size, RATIO)
  for (const cx of [-0.5, 0.5])
    for (const cy of [-0.5 / RATIO, 0.5 / RATIO]) {
      const [dx, dy] = [cx - p.x, cy - p.y]
      const u = (dx * Math.cos(a) + dy * Math.sin(a)) / s
      const v = (dy * Math.cos(a) - dx * Math.sin(a)) / s
      assert.ok(Math.abs(u) <= size.width / 2 + 1e-6, JSON.stringify(p))
      assert.ok(Math.abs(v) <= size.height / 2 + 1e-6, JSON.stringify(p))
    }
}

test('it starts filling the frame, as the cover looked before', () => {
  near(scaleOf(START, wide, RATIO) * wide.height, 1 / RATIO)
  // On its side, what was the height now fills the width.
  near(scaleOf({ ...START, turns: 1 }, wide, RATIO) * wide.height, 1)
})

test('it never leaves part of the frame empty', () => {
  for (const turns of [0, 1, 2, 3])
    for (const tilt of [-45, -10, 0, 7, 45])
      for (const zoom of [0.2, 1, 2.5, 9])
        for (const [x, y] of [
          [0, 0],
          [5, -5],
          [-0.1, 3],
        ])
          fills(fit({ turns, tilt, zoom, x, y }, wide, RATIO), wide)
})

test('it moves freely inside the photo', () => {
  const p = { ...START, zoom: 2, x: 0.1, y: -0.1 }
  const moved = fit(p, wide, RATIO)
  near(moved.x, 0.1)
  near(moved.y, -0.1)
})
