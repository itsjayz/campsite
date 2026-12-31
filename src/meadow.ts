import { terrainAt, groundScale, meadowBounds, type Point } from './world'
import { brush, random } from './pixels'

const { sin, cos, hypot, max, min, floor, abs } = Math
const clamp = (n: number) => max(0, min(1, n))
// Long, broken strokes follow the slope. Sample light at the root of each
// stroke so it drags colour across the boundary, like a nearly dry brush.
function swatches(colors: string[]) {
  const ramp = colors.map((s) =>
    [0, 2, 4].map((i) => parseInt(s.slice(i, i + 2), 16)),
  )
  const palette = Array.from({ length: 128 }, (_, i) => {
    const u = (i / 128) * (ramp.length - 1),
      k = floor(u)
    return ramp[k]
      .map((a, j) =>
        Math.round(a + (ramp[k + 1][j] - a) * (u - k))
          .toString(16)
          .padStart(2, '0'),
      )
      .join('')
  })
  return (v: number) => palette[Math.round(127 * clamp(v))]
}
const dusk = swatches([
  '151722',
  '1c202d',
  '242a37',
  '2c3342',
  '414651',
  '605a55',
])
const earth = swatches([
  '292a33',
  '524339',
  '82644b',
  'ae8862',
  'd2af7e',
  'ffe1a4',
])

export function meadow(c: CanvasRenderingContext2D, light?: Point) {
  const { line, dot, oval } = brush(c),
    r = random(827)
  const { width, height } = meadowBounds
  function value(x: number, y: number) {
    const { patches, soil } = terrainAt(x, y)
    const dx = x - 320,
      dy = y - 220
    const fold =
      sin(0.024 * x + 0.071 * y) +
      0.65 * sin(0.061 * x - 0.11 * y) +
      cos(0.024 * y - 0.012 * x)
    const ambient =
      0.52 -
      0.19 * (dx / 315) ** 2 -
      0.22 * (dy / 165) ** 2 +
      0.035 * fold +
      0.018 * patches +
      (soil ? 0.105 : 0)
    if (!light) return { v: ambient, warm: false }
    const a = x - light.x,
      b = (y - light.y) / groundScale
    // Fire, lantern and the much fainter spill from the tent door.
    const lamp = hypot(a - 111, (b + 72) * 0.95)
    const fire = hypot(a, b)
    const door = hypot(a + 68, b + 105)
    const v =
      max(0.96 - fire / 228, 0.68 - lamp / 186, 0.49 - door / 182) +
      0.044 * fold +
      0.031 * patches +
      (soil ? 0 : -0.045)
    return v > 0.17 ? { v, warm: true } : { v: ambient, warm: false }
  }
  function colour(x: number, y: number, delta = 0) {
    const { v, warm } = value(x, y)
    return (warm ? earth : dusk)(v + delta)
  }
  for (let y = 0; y < height; y += 2) {
    for (let x = 0; x < width;) {
      const w = 2 + floor(r(6))
      dot(x, y, colour(x, y), w, 2)
      x += w
    }
  }
  for (let i = 0; i < 15300; i++) {
    const x = r(width),
      y = r(height),
      len = 2 + r(19)
    const pitch = 0.34 * sin(x * 0.016 - y * 0.02) - 0.09
    const col = colour(x, y, r(0.078) - 0.039)
    for (let n = 0; n < 4; n++) {
      const u = x + r(6) - 3,
        v = y + r(10) - 5,
        k = len * (0.4 + r(0.8))
      line(col, u, v, u + k, v + k * pitch + r(1.8))
    }
  }
  // Frayed edges of the grass banks and scattered stalks of dry grass.
  for (let i = 0; i < 1550; i++) {
    const x = r(width),
      y = r(height)
    const soil = terrainAt(x, y).soil
    if (soil && r() < 0.93) continue
    const h = 1 + r(5) + (y > 315 ? r(6) : 0)
    const shade = r(0.16) - 0.1
    for (let j = 0; j < 12; j++) {
      const u = x + r(15),
        v = y + r(5),
        k = h * r(1.1)
      line(colour(u, v, shade + r(0.115)), u, v, u + r(0.7) * k, v - k)
    }
  }
  for (let i = 0; i < 530; i++) {
    const x = r(width),
      y = r(height)
    const { warm, v } = value(x, y)
    const w = r(2.3)
    if ((warm && r() < 0.75) || (!warm && r() < 0.25)) {
      line(warm ? '35283766' : '11142059', x - w, y + 1, x + w * 2, y)
      dot(x, y - 1, (warm ? earth : dusk)(v - 0.17), w + 1)
      dot(x, y - 2, (warm ? earth : dusk)(v + 0.09))
    }
  }
  for (let i = 0; i < 85; i++) {
    const x = r(width),
      y = r(height)
    if (terrainAt(x, y).soil) continue
    oval(x, y, 5, 1, '15182666')
    for (let j = 0; j < 6; j++) {
      const u = x + r(7) - 4,
        h = 2 + r(6)
      line(colour(x, y, -0.24), u, y, u + r(6) - 2, y - h)
    }
  }
}
export function wind(c: CanvasRenderingContext2D, t: number) {
  const { line } = brush(c),
    r = random(534)
  for (let i = 0; i < 116; i++) {
    const x = r(640),
      y = r(410)
    if ((abs(x - 320) < 222 && y > 86 && y < 335) || terrainAt(x, y).soil)
      continue
    const h = 3 + r(5),
      bend = 1 + 1.6 * sin(t * 1.8 - x * 0.02 + y * 0.016)
    for (let j = 0; j < 4; j++)
      line(
        '71758529',
        x + j * 2,
        y + r(3),
        x + j * 2 + bend + r(4) - 2,
        y - h * r(1.2),
      )
  }
}
