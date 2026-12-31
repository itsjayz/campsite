import type { Point } from './world.ts'
export const smooth = (v: number) => {
  const t = Math.max(0, Math.min(1, v))
  return t * t * (3 - 2 * t)
}

// Keep the trailhead and the fireside at their original pitch. The sightline
// opens across the upper saddle, then again at the north edge of the ridge.
export function sightline(y: number) {
  const saddle = smooth((1180 - y) / 600) * smooth((y - 270) / 260)
  const overlook = smooth((180 - y) / 145)
  return Math.max(saddle, overlook)
}

export function lens(center: Point, tilt: number, zoom: number) {
  const anchor = 180 + tilt * 75
  const pitch = zoom * (1 - 0.51 * tilt)
  const falloff = 0.00092 * tilt
  const scale = (y: number) => 1 / (1 - (y - center.y) * falloff)
  const row = (y: number) => anchor + (y - center.y) * pitch * scale(y)
  const ground = (v: number) =>
    center.y + (v - anchor) / (pitch + (v - anchor) * falloff)
  return { row, ground, scale }
}
