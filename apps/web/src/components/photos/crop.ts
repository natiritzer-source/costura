// Where a photo sits inside the frame of its cover. The frame is 1 wide and
// 1 / ratio tall, and the photo always fills it: no empty corners.
export type Placement = {
  turns: number // quarter turns to the right
  tilt: number // degrees, to straighten it
  zoom: number // 1 is the smallest that fills the frame
  x: number // how far the photo's centre is from the frame's
  y: number
}
export type Size = { width: number; height: number }

export const START: Placement = { turns: 0, tilt: 0, zoom: 1, x: 0, y: 0 }
export const MAX_ZOOM = 4
export const MAX_TILT = 45

export const angleOf = (p: Placement) => p.turns * 90 + p.tilt

// The frame's size measured along the sides of the turned photo.
function needed(p: Placement, ratio: number) {
  const a = (angleOf(p) * Math.PI) / 180
  const [cos, sin] = [Math.cos(a), Math.sin(a)]
  const [w, h] = [1, 1 / ratio]
  return {
    cos,
    sin,
    width: Math.abs(cos) * w + Math.abs(sin) * h,
    height: Math.abs(sin) * w + Math.abs(cos) * h,
  }
}

// Frame widths per pixel of the photo.
export function scaleOf(p: Placement, size: Size, ratio: number): number {
  const n = needed(p, ratio)
  return Math.max(n.width / size.width, n.height / size.height) * p.zoom
}

const between = (n: number, max: number) => Math.min(max, Math.max(-max, n))

// The same placement, moved back if it would leave part of the frame empty.
export function fit(p: Placement, size: Size, ratio: number): Placement {
  const zoom = Math.min(MAX_ZOOM, Math.max(1, p.zoom))
  const tilt = between(p.tilt, MAX_TILT)
  const next = { ...p, zoom, tilt }
  const n = needed(next, ratio)
  const scale = scaleOf(next, size, ratio)
  const roomX = Math.max(0, (size.width * scale - n.width) / 2)
  const roomY = Math.max(0, (size.height * scale - n.height) / 2)
  // Along the photo's own sides, and back.
  const along = between(p.x * n.cos + p.y * n.sin, roomX)
  const across = between(p.y * n.cos - p.x * n.sin, roomY)
  return {
    ...next,
    x: along * n.cos - across * n.sin,
    y: along * n.sin + across * n.cos,
  }
}
