// Projected world pixels, +x right, +y downhill. Ground contacts are float
// coordinates. Camera zoom and pixel rounding never change terrain queries.
export type Point = { x: number; y: number }
export const viewport = { width: 640, height: 360 }
export const meadowBounds = { x: 0, y: 0, width: viewport.width, height: 410 }
export const viewCenter = { x: 320, y: 216 }
export const clearing = { x: 320, y: 230 }

const { sin, cos, abs, hypot, max } = Math
// Orthographic shortening along the ground plane for the elevated view.
export const groundScale = Math.sin((38 * Math.PI) / 180)
export const trailCenter = (y: number) =>
  330 - (y - 223) * 1.62 + 32 * sin((y - 222) / 33)

export function terrainAt(x: number, y: number) {
  const dx = x - clearing.x,
    dy = y - clearing.y
  const patches =
    sin(x * 0.071 + y * 0.15) +
    cos(y * 0.27 - x * 0.09) +
    sin(x * 0.37 + y * 0.62) * 0.45 +
    sin(y * 0.94 + x * 0.11) * 0.4
  const inClearing =
    hypot(dx / 142, dy / (142 * groundScale)) < 0.91 + patches * 0.089
  const onTrail = abs(x - trailCenter(y)) < 34 + max(0, dy) * 0.21 + patches * 6
  return { patches, inClearing, onTrail, soil: inClearing || onTrail }
}
