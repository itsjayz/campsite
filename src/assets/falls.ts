import { brush, random } from '../pixels'
import { lip, projected, rises } from '../elevation'
import type { WorldRenderer } from '../renderer'
import { spring } from '../trail'

export function falls(world: WorldRenderer) {
  const { x } = spring
  const rise = rises[1]
  const crest = lip(rise, x)
  const height = rise.drop + 18
  const y = projected({ x, y: crest }).y
  world.layer(
    'cascade',
    -4,
    (c, t) => {
      c.save()
      c.translate(99, 106)
      const { line, oval, poly, dot } = brush(c),
        r = random(9622)
      // A spring in the shaded shelf, with a plunge pool below the lip.
      for (const [cx, cy, w, h] of [
        [9, -31, 44, 43],
        [-8, height, 64, 31],
      ]) {
        oval(cx, cy, w + 7, h + 6, '222938')
        for (let i = 0; i < 75; i++) {
          const a = r(6.28),
            u = cx + Math.cos(a) * (w + r(9)),
            v = cy + Math.sin(a) * (h + r(6))
          oval(u, v, 5 + r(6), 4 + r(3), '272d3b')
          oval(u + 2, v - 4, 4 + r(5), 2 + r(3), i % 3 ? '535051' : '525b40')
          line('93805a', u, v - 6, u + 7, v - 5)
        }
        oval(cx, cy, w, h, '213941')
        oval(cx, cy, w - 6, h - 4, '2e4b50')
        for (let i = 0; i < 220; i++) {
          const a = r(6.28),
            k = r(0.91),
            u = cx + Math.cos(a) * w * k,
            v = cy + Math.sin(a) * h * k
          dot(
            u,
            v,
            i % 3 ? '80b6ac52' : '182e3e66',
            2 + r(9) + 2 * Math.cos(t * 4 + a * 7),
          )
        }
      }
      poly('254044', -26, -19, 32, -13, 39, height, -38, height)
      for (let i = 0; i < 74; i++) {
        const u = r(56) - 28
        const current = (v: number) =>
          u * (1 + (v / height) * 0.23) + 4 * Math.sin((v / height) * 3)
        line(
          i % 3 ? '497477' : '28414d',
          u,
          -8,
          current(46),
          46,
          current(height),
          height,
        )
        const v = (t * (65 + r(45)) + r(height)) % height
        line(
          i % 5 ? '92cdc592' : 'e2edde',
          current(v),
          v - 8,
          current(v + 9),
          v + 1,
          current(v + 18),
          v + 13,
        )
        oval(
          u,
          -6 + Math.sin(i + t * 4) * 3 + Math.sin(u / 6) * 4,
          3,
          2,
          'bbdfd87a',
        )
        const a = i * 13 + t * 4
        oval(u * 1.25, height + 8 * Math.cos(a), 4 + r(7), 2 + r(4), 'b3d8d78a')
        dot(u * 1.5, height - 12 + 10 * Math.sin(a), 'd2e5d7', 2, 2)
      }
      c.restore()
    },
    true,
    { x: x - 99, y: y - 106, width: 198, height: height + 167 },
  )
}
