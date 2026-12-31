import { rises, lip, halfWidth } from '../elevation'
import { east, west } from '../trail'
import { brush, random } from '../pixels'
import type { Ink } from '../raster'

type Path = number[][]
// Catmull-Rom centreline shared with the dirt path painter.
export function pathPoint(path: Path, i: number, t: number) {
  const point = (j: number) => path[Math.max(0, Math.min(j, path.length - 1))]
  function coord(k: number) {
    const a = point(i - 1)[k],
      b = point(i)[k],
      d = point(i + 1)[k],
      e = point(i + 2)[k]
    return (
      b +
      0.5 *
        t *
        (d - a + t * (2 * a - 5 * b + 4 * d - e + t * (3 * b - a - 3 * d + e)))
    )
  }
  return { x: coord(0), y: coord(1) }
}

export function steps(c: Ink) {
  const { line, dot, oval, poly } = brush(c),
    r = random(921)
  let z = 0
  for (const rise of rises) {
    const { top, drop, count, foot } = rise
    const left = west(top) - 6,
      right = east(top) + 6
    const rim = (x: number) => lip(rise, x) + z
    // Extrude the collision contour. Cool recessed clefts and sunlit facets.
    for (let x = left; x < right; x++) {
      const y = rim(x)
      dot(x, y - 1, '252537', 2, drop + 3)
      for (let j = 0; j < 4; j++)
        dot(x - j * 3, y + drop, '141a2b37', 2, 6 + j * 6 + r(7))
    }
    for (let x = left; x < right;) {
      const w = 18 + r(54),
        base = rim(x + w * 0.5),
        normal = (rim(x + w) - rim(x)) / w
      for (let v = drop + 2; v > 0;) {
        const h = Math.min(v, 14 + r(34)),
          a = x + r(7) - 5,
          b = x + w + r(6),
          y = base + v - h,
          u = a + w * (0.3 + r(0.48))
        const col =
          normal > 0.15 ? '5a5050' : normal < -0.12 ? '363745' : '47434a'
        poly(
          '2d2e3e',
          a,
          y + 3,
          b - 6,
          y,
          b + 3,
          y + h - 5,
          u,
          y + h + 4,
          a - 4,
          y + h - 1,
        )
        poly(
          col,
          a,
          y + 3,
          u,
          y - 2,
          b - 3,
          y + 3,
          b - 6,
          y + h * 0.64,
          u - 3,
          y + h - 3,
          a + 5,
          y + h * 0.73,
        )
        poly('2326339c', a, y + 4, u, y + 6, u - 9, y + h - 5, a - 4, y + h)
        poly('887060a3', a, y + 3, u, y - 2, b - 3, y + 3, u - 5, y + 6)
        line('67605c', b - 4, y + 4, u, y + 7, u - 6, y + h - 5)
        for (let j = 0; j < 32; j++) {
          const dx = a + r(w),
            dy = y + r(h)
          line(j % 3 ? '24263557' : '97876d57', dx, dy, dx + r(7), dy - r(4))
        }
        v -= h
      }
      x += w - 2
    }
    for (let x = left; x < right; x += 1 + r(2)) {
      const y = rim(x)
      const reach = 6 + 6 * Math.sin(x / 13) + r(8)
      dot(x, y - 3, '39352e', 4, reach + 6)
      dot(x, y - 4, '50583b', 4, reach)
      line('8b8855', x, y, x + r(6), y - 4 - r(10))
      if (r() < 0.13) {
        const a = x + r(10) - 6,
          b = y + reach + r(22)
        line('28262b', x, y + 3, a, b, a - 5, b + 12)
        line('896548', x + 1, y + 2, a + 1, b, a + 5, b + 7)
      }
      if (r() < 0.36) {
        const v = y + drop + r(9)
        oval(x, v, 5 + r(8), 3 + r(4), '202b32')
        for (let j = 0; j < 8; j++)
          line(j % 3 ? '45543b' : '797448', x, v, x + r(22) - 10, v - r(16))
      }
    }
    for (const x of rise.stairs) {
      const w = halfWidth,
        run = (foot - top) / count,
        h = drop / count
      const base = top + z
      for (const d of [-1, 1]) {
        const a = x + w * d
        poly(
          '282433',
          a,
          base,
          a + d * 11,
          base + 4,
          a + d * 11,
          base + drop + 6,
          a + d * 7,
          foot + z + drop,
          a,
          foot + z + drop,
        )
        poly(
          '191b2c70',
          a,
          base + drop,
          a + d * 26,
          base + drop,
          a + d * 8,
          foot + z + drop + 9,
          a,
          foot + z + drop + 5,
        )
      }
      for (let i = 0; i < count; i++) {
        const v = base + i * (run + h) + run / 2,
          u = x - w - 1
        const shade = Math.sin(i * 0.57 + top + x) * 0.5 + 0.5
        dot(u, v - run, shade > 0.6 ? '8f7356' : '766451', 2 * w + 2, run + 1)
        dot(u, v, '443439', 2 * w + 2, h + 1)
        dot(u, v + h - 2, '261f2d', 2 * w + 2, 2)
        dot(u, v - 2, shade > 0.6 ? 'c5a176' : 'ad916d', 2 * w + 2, 2)
        for (let a = 0; a < 8; a++) {
          const dx = u + r(86)
          dot(dx, v - 1 - r(4), a % 2 ? '52413585' : 'd5b5866c', r(14), 2)
        }
        const split = x - 35 + r(70)
        line('40353a', split, v - run, split - 2, v + 1, split, v + h)
        for (let k = 0; k < 32; k++)
          dot(
            u + r(95),
            v - 5 + r(h + 3),
            k % 2 ? '4a35367a' : 'ddbe8877',
            r(7),
          )
        for (const d of [-1, 1]) {
          const a = x + d * (w + 4)
          oval(a, v, 7, run + 2, '39343c')
          oval(a, v - 5, 7, 5, '716555')
          line('ba9669', a - 5, v - 5, a + 4, v - 8)
          if (r() < 0.78)
            for (let k = 0; k < 10; k++)
              line(k % 3 ? '525b3d' : 'a19356', a, v, a + d * r(14), v - r(13))
        }
      }
    }
    z += drop
  }
}
