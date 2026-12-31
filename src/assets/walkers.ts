import { grade } from '../elevation'
import { brush } from '../pixels'
import type { Walker, Walk } from '../walk'
const { round, sin, abs, max } = Math
function direction(p: Walker) {
  return {
    side: abs(p.heading.x) > 0.45,
    back: p.heading.y < -0.42,
    step: p.moving ? sin(p.stride) : 0,
  }
}
export function hiker(
  c: CanvasRenderingContext2D,
  p: Walker,
  t: number,
  packed = true,
  throwAge = 1,
) {
  const { oval, poly, line, dot } = brush(c)
  const { side, back, step } = direction(p)
  const climb = grade(p) * abs(p.heading.y)
  const ink = '141825'
  if (p.heading.x < 0) c.scale(-1, 1)
  oval(-4, 1, 16, 4, '17172977')
  for (const d of [-1, 1]) {
    const knee = d * 4 + round(step * d * (side ? 5 : 1))
    const foot = d * 4 + round(step * d * (side ? 7 : 1))
    const y =
      -3 +
      round(step * d * (side ? 1 : 4) * (back ? -1 : 1)) -
      round(
        (3 + climb * 3) * max(0, d * sin(p.stride + 1.57)) * (p.moving ? 1 : 0),
      )
    poly(
      ink,
      d * 4 - 4,
      -23,
      d * 4 + 4,
      -23,
      knee + 3,
      -12,
      foot + 3,
      y,
      foot - 3,
      y,
      knee - 4,
      -11,
    )
    line('414158', d * 4 + 2, -19, knee + 2, -12, foot + 2, y - 2)
    oval(foot + (side ? 2 : 0), y, side ? 5 : 4, 3, ink)
    dot(foot - 2, y - 2, '804b36', 6, 3)
    dot(foot - 2, y + 1, 'be8a56', side ? 8 : 5)
  }
  c.translate(
    round(side ? 2 + climb * 2 : step),
    p.moving ? -round(abs(step) * (2 + climb)) : +(sin(t * 2) > 0),
  )
  poly('12273a', -10, -19, -11, -35, -6, -41, 7, -40, 11, -33, 9, -19, 0, -17)
  poly('21546a', -8, -22, -9, -34, -5, -39, 6, -39, 9, -33, 8, -20)
  for (let i = 0; i < 3; i++)
    line('163949', -8, -23 - 5 * i, 2, -22 - 5 * i, 8, -23 - 5 * i)
  if (!back) line('83938b', side ? 6 : 0, -37, side ? 8 : 0, -21)
  for (const d of [-1, 1]) {
    if (d === 1 && throwAge < 0.52) {
      const lift = Math.sin(Math.min(1, throwAge / 0.52) * Math.PI)
      const x = 7 + lift * (side ? 17 : 10),
        y = -23 - lift * (back ? 25 : 18)
      for (let j = -3; j <= 3; j++)
        line('132839', 6 + j, -36, 12 + j, -31 - lift * 5, x + j, y)
      line('43808a', 7, -36, 13, -31 - lift * 5, x, y)
      oval(x, y, 3, 3, 'c2875b')
      continue
    }
    const x = side ? d * 4 : d * 10,
      u = x - round(step * d * (side ? 7 : 2)),
      v = -22 - round(abs(step) * 2)
    oval(u, v, 3, 4, '995e43')
    poly('132839', x - 4, -36, x + 3, -36, u + 4, v, u - 3, v + 2, x - 4, -29)
    line('43808a', x + 2, -35, x + 3, -30, u + 2, v - 2)
    line('24546a', x, -36, x, -30, u, v)
  }
  if (packed && (back || side)) {
    const x = side ? -9 : 0
    oval(x, -29, 9, 11, '40272a')
    dot(x - 7, -35, '824831', 14, 13)
    dot(x - 5, -29, 'af6538', 10, 6)
    dot(x - 8, -38, '565b50', 17, 5)
    line('b29970', x - 7, -38, x + 7, -38)
    for (const a of [-5, 4]) {
      dot(x + a, -38, '382430', 2, 12)
      dot(x + a, -30, 'e2ae6b', 2, 2)
    }
  }
  const head = side ? 4 : 0
  oval(head, -45, 8, 9, ink)
  if (!back) {
    oval(head + (side ? 4 : 0), -44, side ? 4 : 6, 5, '6c3831')
    dot(head + (side ? 7 : 4), -45, 'd7905c', 2, 4)
  }
  oval(head - 1, -40, 10, 4, '662e39')
  line('dfac76', head - 9, -41, head, -39, head + 8, -41)
  oval(head, -51, 8, 7, '232a40')
  line('6f8092', head - 7, -54, head - 4, -57, head + 2, -58)
  dot(head - 8, -51, '38435b', 17, 5)
  line('c5b899', head - 8, -50, head, -49, head + 8, -50)
}

export function companion(c: CanvasRenderingContext2D, state: Walk, t: number) {
  const { oval, poly, dot } = brush(c),
    p = state.dog
  const { side, back, step } = direction(p)
  if (p.heading.x < 0) c.scale(-1, 1)
  const gold = 'd28543',
    rust = '994826',
    cream = 'ffe1a4',
    shade = '522b26'
  oval(-3, 1, side ? 19 : 12, 4, '1a182955')
  if (state.stretch > 0) return bow(c, state.stretch, t)
  for (const d of [-1, 1])
    for (const a of [-1, 1]) {
      const x = (side ? d * 10 : a * 5) + round(step * a * d * (side ? 5 : 1))
      const y =
        round(step * a * d * (side ? 2 + grade(p) * 2 : 3 + grade(p) * 2)) -
        2 +
        (side ? 0 : d * 3)
      dot(x - 2, y - 9, d === 1 ? rust : gold, 4, 10)
      dot(x - 1, y - 2, cream, 4, 3)
    }
  c.translate(0, -round(abs(step) * 2))
  oval(0, -12, side ? 16 : 9, side ? 8 : 11, shade)
  oval(0, -14, side ? 15 : 9, 8, gold)
  oval(side ? 3 : 0, -12, side ? 10 : 7, 6, side || !back ? cream : rust)
  const tail = () => {
    const x = side ? -13 : back ? -3 : 0,
      y = side ? -14 : back ? -7 : -20
    const k = round(sin(t * (state.fetch ? 16 : 7)) * (state.fetch ? 5 : 3))
    for (let j = 0; j < 5; j++)
      oval(x - j * 2 + k, y - j * 2, 3, 3, j < 3 ? gold : cream)
    oval(x - 6 + k, y - 10, 3, 2, cream)
  }
  if (!back) tail()
  const x = side ? 14 : 0,
    y = (side ? -18 : -21) + (state.sniffing ? 10 : state.barking ? -4 : 0)
  oval(x - 2, y + 4, 8, 5, '27606a')
  oval(x, y, 8, 8, rust)
  oval(x + 1, y - 1, 7, 7, gold)
  for (const d of [-1, 1]) {
    const u = x + d * 5
    poly(shade, u - 4, y - 3, u + d * 2, y - 13, u + 4, y - 3)
    poly(gold, u - 3, y - 3, u + d * 2, y - 11, u + 3, y - 3)
  }
  if (side || !back) {
    const muzzle = side ? x + 6 : x
    oval(muzzle, y + 3, 6, 4, cream)
    dot(muzzle + (side ? 4 : -1), y + 1, '1b1521', 3, 2)
    dot(x + 3, y - 2, '181722', 2, 2)
    if (!side) dot(x - 4, y - 2, '181722', 2, 2)
    if (state.fetch?.returning) {
      oval(muzzle + 2, y + 6, 5, 5, '702636')
      oval(muzzle + 2, y + 5, 4, 4, 'ed5035')
      dot(muzzle, y + 3, 'ffda87', 3, 2)
    }
    if (state.barking) dot(muzzle, y + 5, shade, 6, 2)
  }
  if (back && !side) {
    dot(-7, -18, '2e5860', 15, 3)
    dot(-5, -18, '76b9a5', 7)
    oval(0, -12, 6, 5, rust)
  }
  if (back) tail()
}

// A long morning stretch: chest to the ground, tail in the air.
function bow(c: CanvasRenderingContext2D, k: number, t: number) {
  const { oval, poly, dot } = brush(c)
  const gold = 'd28543',
    rust = '994826',
    cream = 'ffe1a4',
    shade = '522b26'
  const low = round(7 * k),
    reach = round(9 * k)
  // Hind legs stay tall. The front paws slide forward.
  for (const [x, tone] of [
    [-12, rust],
    [-8, gold],
  ] as const) {
    dot(x - 2, -12, tone, 4, 12)
    dot(x - 1, -3, cream, 4, 3)
  }
  for (const [x, tone] of [
    [8, rust],
    [11, gold],
  ] as const) {
    poly(tone, x - 2, -13 + low, x + 2, -13 + low, x + reach + 2, 0, x + reach - 2, 0)
    dot(x + reach - 1, -2, cream, 6, 3)
  }
  for (let j = 0; j < 6; j++)
    oval(
      -14 - j + sin(t * 9) * j * 0.4,
      -17 - j * 2 - k * 3,
      3,
      3,
      j < 4 ? gold : cream,
    )
  for (let i = 0; i <= 8; i++) {
    const f = i / 8
    oval(-9 + f * 18, -13 + f * low, 8, 8 - f, shade)
  }
  for (let i = 0; i <= 8; i++) {
    const f = i / 8
    oval(-9 + f * 18, -15 + f * low, 7, 7 - f, gold)
  }
  oval(6, -10 + low, 6, 3, cream)
  const x = 16 + round(3 * k),
    y = -18 + low
  oval(x - 3, y + 4, 7, 5, '27606a')
  oval(x, y, 8, 8, rust)
  oval(x + 1, y - 1, 7, 7, gold)
  for (const d of [-1, 1]) {
    const u = x - 2 + d * 4
    poly(shade, u - 4, y - 3, u - 3, y - 12, u + 4, y - 3)
    poly(gold, u - 3, y - 3, u - 2, y - 10, u + 3, y - 3)
  }
  oval(x + 6, y + 3, 6, 4, cream)
  dot(x + 10, y + 1, '1b1521', 3, 2)
  // Eyes squeezed shut
  dot(x + 2, y - 2, '181722', 4, 1)
}
