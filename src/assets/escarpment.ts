import { brush, random } from '../pixels'
import type { Ink } from '../raster'
import { east, west } from '../trail'

// Layered stone faces descend past the playable edge to a wooded ravine.
// Clipping to the same rim as movement keeps the grass lip continuous.
export function escarpment(c: Ink) {
  const { line, poly, oval, dot } = brush(c),
    r = random(645)
  for (const d of [-1, 1]) {
    const edge = d === 1 ? east : west
    c.save()
    c.beginPath()
    for (let y = 50; y < 1840; y += 2) c.lineTo(edge(y) + d * 3, y)
    c.lineTo(493 + d * 1760, 1840)
    c.lineTo(493 + d * 1760, 50)
    c.closePath()
    c.clip()
    if (d === 1) {
      for (let x = 940; x < 2260; x += 2) {
        const y = 80 + 19 * Math.sin(x / 46) + 10 * Math.cos(x / 35) + r(9)
        dot(x, y - 4, '223647', 2, 6)
        dot(x, y, '2b3847', 2, 1800)
      }
      for (let y = 90; y < 1840; y += 2) {
        const x = east(y) + 95 + 38 * Math.sin(y / 155)
        dot(x, y, '293346', 500, 3)
        dot(x + 82 + 29 * Math.cos(y / 85), y, '353f51', 510, 3)
        dot(x + 168 + 46 * Math.sin(y / 60), y, '2b3847', 510, 3)
      }
      for (let i = 0; i < 18500; i++) {
        const y = 84 + r(1750),
          x = east(y) + 92 + r(810)
        const v = Math.sin(y / 55 + x / 41) + Math.sin(y / 98)
        oval(x, y, 3 + r(10), 2 + r(6), v > 0 ? '1e293c75' : '3e48584a')
        if (r() < 0.23) {
          const h = 5 + r(19)
          poly('1b2a39a8', x - h * 0.3, y, x, y - h, x + h * 0.3, y)
          line('59605477', x, y - h, x + 3, y - h * 0.35)
        }
      }
    }
    // Step by distance along the rim, so facets stay close where it runs
    // level as well as where it falls away.
    const pace = (y: number) =>
      Math.max(1, Math.abs(edge(y + 2) - edge(y)) / 2.4)
    for (let y = 55; y < 1840; y += (4 + r(10)) / pace(y)) {
      const x = edge(y),
        h = 35 + r(64),
        w = d * (9 + r(23))
      poly(
        '192131',
        x,
        y,
        x + w,
        y - 4,
        x + w * 1.55,
        y + h,
        x + w * 0.9,
        y + h + 12,
        x,
        y + 5,
      )
      poly(
        '313445',
        x,
        y,
        x + w * 0.53,
        y - 1,
        x + w * 0.98,
        y + h * 0.86,
        x + w * 0.3,
        y + h * 0.59,
      )
      for (let i = 0; i < 13; i++) {
        const a = r(0.9),
          v = y + r(13)
        line(
          i % 4 ? '22293c85' : '57526077',
          x + w * a,
          v,
          x + w * (a + 0.3),
          v + r(h * 0.8),
        )
      }
      poly(
        '484957',
        x,
        y - 7,
        x + w * 0.67,
        y - 6,
        x + w,
        y - 2,
        x + w * 0.5,
        y + 4,
        x,
        y + 2,
      )
      line('726253', x, y - 7, x + w * 0.6, y - 6, x + w, y - 2)
      for (let j = 0; j < 10; j++) {
        const u = x + w * r(0.48),
          v = y + r(8) - 6
        line('3a4235', u, v, u + d * 3, v - r(10))
      }
    }
    c.restore()
  }
}
