import { brush, random } from '../pixels'
import { shell } from '../fireworks'
import {
  climb,
  fuse,
  linkAt,
  links,
  linkSpot,
  rise,
  shotAt,
  shotRise,
  shots,
  spinnerAt,
  type Cracker,
  type Crackers,
} from '../crackers'
import type { Point } from '../world'

const { sin, cos, floor, min, max } = Math
type C = CanvasRenderingContext2D

// Small painted pieces, shared by the box and the ground. Origin at the base.
export function piece(c: C, kind: number) {
  const { dot, poly, line, oval } = brush(c)
  if (kind === 0) {
    line('8b8d97', -9, 0, 3, -13)
    line('5b5560', 0, -10, 7, -17)
    line('a39a92', 1, -10, 8, -17)
  } else if (kind === 1) {
    poly('6d2336', -8, 0, 0, -17, 8, 0)
    poly('b73a44', -7, 0, 0, -16, 2, 0)
    line('f2bd5a', -5, -4, 5, -4)
    line('f2bd5a', -3, -9, 3, -9)
    dot(-1, -18, 'd8cdb4', 2, 3)
  } else if (kind === 2) {
    oval(0, -2, 9, 5, '3b2436')
    oval(0, -3, 8, 4, 'c8513f')
    oval(0, -3, 5, 2, 'f0b552')
    oval(0, -3, 2, 1, '7f2b3a')
    line('d8cdb4', 8, -3, 11, -5)
  } else if (kind === 3) {
    line('8a6a48', 2, 0, 2, -12)
    dot(-2, -18, '26607a', 6, 12)
    dot(-2, -18, '49a3ae', 2, 12)
    dot(-2, -13, 'f2d27c', 6, 2)
    poly('d8483f', -4, -18, 1, -25, 6, -18)
    // The glass bottle that holds the stick upright.
    dot(-2, -6, '6fa08aa0', 8, 6)
    dot(-1, -6, 'cfe8d0a0', 1, 5)
  } else if (kind === 4) {
    for (let i = 0; i < 7; i++) {
      const x = -13 + i * 4,
        y = -5 + 2 * sin(i)
      dot(x, y, '7f1f2c', 3, 6)
      dot(x, y, 'd8453e', 2, 5)
      dot(x, y, 'f0c46a', 2, 1)
    }
    line('cdbfa2', -13, -7, 15, -6)
  } else {
    dot(-11, -13, '2d2745', 22, 13)
    dot(-11, -13, '4d4a83', 20, 11)
    for (let i = 0; i < 4; i++) oval(-7 + i * 5, -13, 2, 1, '14121f')
    dot(-9, -8, 'f2bd5a', 16, 2)
    dot(-3, -10, 'e06a4f', 5, 6)
  }
}

function smokePuffs(
  c: C,
  x: number,
  y: number,
  t: number,
  n: number,
  seed: number,
  a: number,
) {
  const r = random(seed)
  const { oval } = brush(c)
  c.globalAlpha = a
  for (let i = 0; i < n; i++) {
    const u = (t * (0.16 + r(0.1)) + r()) % 1
    c.globalAlpha = a * sin(u * 3.14)
    oval(
      x + r(18) - 9 + u * 34,
      y - 8 - u * 58,
      4 + u * 13,
      3 + u * 9,
      'a9afc3',
    )
  }
  c.globalAlpha = 1
}
function star(
  c: C,
  x: number,
  y: number,
  size: number,
  t: number,
  seed: number,
) {
  const { line, dot } = brush(c)
  const r = random(seed + floor(t * 15) * 31)
  for (let i = 0; i < 26; i++) {
    const a = r(6.283),
      far = size * (0.35 + r(0.75)),
      near = far * (0.2 + r(0.45))
    const u = x + cos(a) * far,
      v = y + sin(a) * far
    line(
      i % 3 ? 'ffcf78' : 'fff3c8',
      x + cos(a) * near,
      y + sin(a) * near,
      u,
      v,
    )
    if (i % 4 === 0) {
      dot(u - 1, v, 'fffbe8', 3, 1)
      dot(u, v - 1, 'fffbe8', 1, 3)
    }
  }
  dot(x - 2, y - 2, 'ffffff', 4, 4)
}

function draw(c: C, k: Cracker, box: Crackers, time: number, hand: Point) {
  const { dot, line, oval } = brush(c)
  const t = box.age(k, time),
    s = box.strength(k, time),
    { x, y } = k.ground
  if (k.kind === 0) {
    line('8f8b8d', hand.x, hand.y + 7, hand.x + 1, hand.y)
    if (t < 0) star(c, hand.x + 1, hand.y - 1, 5, time, k.seed)
    else star(c, hand.x + 1, hand.y - 1, 7 + 18 * s, time, k.seed)
    return
  }
  const gone =
    (k.kind === 3 && t > 0) ||
    (k.kind === 4 && t > 0) ||
    (k.kind === 2 && t > 0)
  c.save()
  c.translate(Math.round(x), Math.round(y))
  oval(0, 0, 10, 3, '10142680')
  if (!gone) piece(c, k.kind)
  c.restore()
  if (t < 0) {
    // The flame eats down the fuse toward the paper.
    const u = max(0, -t / fuse[k.kind])
    const tip = [0, -17, -4, -3, -6, -4][k.kind]
    line('b9a98a', x, y + tip, x + 9 * u, y + tip - 5 * u)
    star(c, x + 9 * u, y + tip - 5 * u, 5, time, k.seed)
    return
  }
  if (k.kind === 1) {
    smokePuffs(c, x, y - 40, t, 9, k.seed, 0.16 * s)
    c.globalCompositeOperation = 'lighter'
    for (let i = 0; i < 290; i++) {
      const life = 1.1
      const run = t + (i / 290) * life,
        lap = floor(run / life),
        age = run - lap * life
      if (t - age < 0) continue
      const r = random(k.seed + i * 71 + lap * 1303)
      const vx = (r() + r() - 1) * 104 * (0.5 + 0.5 * s),
        vy = -(172 + r(104)) * (0.35 + 0.65 * s)
      const px = (a: number) => x + vx * a + 6 * a * a,
        py = (a: number) => y - 17 + vy * a + 128 * a * a
      if (py(age) > y + 2) continue
      const crackle = i % 9 === 0 && age > 0.5
      const color =
        age < 0.2
          ? 'fff8dd'
          : age < 0.5
            ? 'ffd67e'
            : crackle
              ? 'd9fff0'
              : 'ff9a45'
      c.globalAlpha = min(1, (life - age) * 2.6)
      line(
        color,
        px(max(0, age - 0.035)),
        py(max(0, age - 0.035)),
        px(age),
        py(age),
      )
      dot(px(age), py(age), color, 2, 2)
      if (crackle) {
        dot(px(age) - 2, py(age), 'ffffff', 6, 1)
        dot(px(age), py(age) - 2, 'ffffff', 1, 6)
      }
    }
    c.globalAlpha = 1
    oval(x, y - 18, 3, 4, 'fff6cf')
    c.globalCompositeOperation = 'source-over'
  } else if (k.kind === 2) {
    const at = spinnerAt(k, t)
    smokePuffs(c, at.x, at.y, t, 6, k.seed, 0.12 * s)
    c.globalCompositeOperation = 'lighter'
    const tint = [
      ['ffd06e', 'ff9240'],
      ['ffb39a', 'ff5f5a'],
      ['d8ffd9', '6fe0a8'],
    ][floor(t / 2) % 3]
    // Sparks leave on the tangent, so the wheel draws curling arms.
    for (let i = 0; i < 230; i++) {
      const age = (i / 230) * 0.42
      if (t < age) continue
      const r = random(k.seed + i * 13)
      const a = (t - age) * 23 * (0.4 + 0.6 * s) + (i % 3) * 2.094
      const d = 6 + age * (165 + r(90)) * s
      const u = at.x + cos(a + age * 1.6) * d,
        v = at.y - 3 + sin(a + age * 1.6) * d * 0.58 - sin(age * 7) * 4
      c.globalAlpha = 1 - age / 0.44
      dot(
        u,
        v,
        age < 0.08 ? 'fffbe0' : i % 2 ? tint[0] : tint[1],
        2,
        age < 0.2 ? 2 : 1,
      )
    }
    c.globalAlpha = 1
    oval(at.x, at.y - 3, 6, 3, 'fff3c0')
    c.globalCompositeOperation = 'source-over'
    oval(at.x, at.y - 3, 2, 1, '8d3a30')
  } else if (k.kind === 3) {
    dot(x - 2, y - 6, '6fa08a', 8, 6)
    const b = box.burst(k)
    if (t < climb) {
      const at = (q: number) => {
        const u = rise(max(0, q) / climb)
        return { x: x + (b.x - x) * u, y: y - 14 + (b.y - y + 14) * u }
      }
      c.globalCompositeOperation = 'lighter'
      for (let i = 1; i < 34; i++) {
        const q = t - i * 0.017
        if (q < 0) break
        const p = at(q),
          j = sin(i * 47 + floor(t * 15)) * (1 + i * 0.12)
        c.globalAlpha = 1 - i / 34
        dot(
          p.x + j,
          p.y + 4,
          i < 6 ? 'fff3c4' : i < 17 ? 'ffbf62' : 'e0673a',
          i < 9 ? 3 : 2,
          3,
        )
      }
      c.globalAlpha = 1
      c.globalCompositeOperation = 'source-over'
      const p = at(t)
      dot(p.x - 1, p.y - 7, '49a3ae', 4, 9)
      dot(p.x - 1, p.y - 9, 'd8483f', 4, 3)
    } else {
      c.globalCompositeOperation = 'lighter'
      shell(c, b, t - climb)
      c.globalAlpha = 1
      c.globalCompositeOperation = 'source-over'
    }
  } else if (k.kind === 4) {
    smokePuffs(c, x, y, t, 12, k.seed, 0.26 * min(1, t, (5 - t) * 0.9))
    for (let i = 0; i < links; i++) {
      const p = linkSpot(k, i),
        d = t - linkAt(i)
      if (d < 0) {
        dot(p.x, p.y - 4, '7f1f2c', 2, 5)
        dot(p.x, p.y - 4, 'e04c42', 1, 4)
        continue
      }
      const r = random(k.seed + i * 91)
      // Torn paper hops out and stays on the ground until the show is over.
      for (let j = 0; j < 5; j++) {
        const f = min(1, d * 2.4),
          u = p.x + (r(60) - 30) * f,
          v = p.y + (r(24) - 10) * f - sin(f * 3.14) * (8 + r(16))
        dot(u, v, j % 2 ? 'c23c3c' : 'e7b0a0', 2, 1)
      }
      if (d < 0.14) {
        c.globalCompositeOperation = 'lighter'
        c.globalAlpha = 1 - d / 0.16
        oval(p.x, p.y - 3, 7, 6, 'ffd98c')
        oval(p.x, p.y - 3, 4, 3, 'ffffff')
        for (let j = 0; j < 9; j++) {
          const a = r(6.283),
            l = 9 + r(13)
          line(
            'fff0bd',
            p.x + cos(a) * 5,
            p.y - 3 + sin(a) * 4,
            p.x + cos(a) * l,
            p.y - 3 + sin(a) * l * 0.8,
          )
        }
        c.globalAlpha = 1
        c.globalCompositeOperation = 'source-over'
      }
    }
  } else {
    smokePuffs(c, x, y - 12, t, 7, k.seed, 0.16)
    c.globalCompositeOperation = 'lighter'
    for (let i = 0; i < shots; i++) {
      const d = t - shotAt(i)
      if (d < 0) break
      const b = box.burst(k, i)
      if (d < 0.12) oval(x, y - 15, 8, 6, 'ffd890')
      if (d < shotRise)
        for (let j = 0; j < 20; j++) {
          const q = d - j * 0.02
          if (q < 0) break
          const u = rise(q / shotRise)
          c.globalAlpha = 1 - j / 20
          dot(
            x + (b.x - x) * u,
            y - 14 + (b.y - y + 14) * u,
            j < 4 ? 'fff6d2' : 'ffb158',
            j < 6 ? 3 : 2,
            3,
          )
        }
      else if (d - shotRise < 2.95) shell(c, b, d - shotRise)
      c.globalAlpha = 1
    }
    c.globalCompositeOperation = 'source-over'
  }
}
export function crackerShow(
  box: Crackers,
  time: () => number,
  hand: () => Point,
) {
  return (c: C) => {
    for (const k of box.live) {
      c.save()
      draw(c, k, box, time(), hand())
      c.restore()
    }
  }
}
