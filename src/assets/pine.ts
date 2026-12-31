import { brush, random } from '../pixels'
import type { Ink } from '../raster'
import { groundScale } from '../world'

// One construction for every pine. The trunk is a true vertical through the
// foot. Roots and boughs both radiate on the ground plane, foreshortened by
// the same factor, so each tree is seen from the one fixed camera.
type C = Ink
const { sin, cos, max, min, floor } = Math
const squash = groundScale * 0.78
export const crownWidth = (h: number) => 0.235 * h + 12
export const crownBase = (h: number) => 0.3 * h
export const girth = (h: number) => 5 + h * 0.021

const bark = ['1c1a22', '2c2529', '40322f', '57423a', '735544', '96704f']
const needles = ['111a22', '192630', '22343a', '2f463f', '465a47', '6b7450']

export function trunk(c: C, h: number, index: number) {
  const { line, dot, oval } = brush(c),
    r = random(3170 + index * 57)
  const w = girth(h)
  // Contact shade where the roots enter the soil.
  oval(-3, 1, w * 2.9, w * 1.15, '14182170')
  oval(0, 0, w * 2, w * 0.85, '12151dae')
  const roots = Array.from({ length: 9 }, (_, i) => ({
    a: (i / 9) * 6.283 + r(0.5),
    len: w * (1.9 + r(1.7)),
    curl: r(0.9) - 0.45,
  })).sort((a, b) => sin(a.a) - sin(b.a))
  function root({ a, len, curl }: (typeof roots)[number]) {
    for (let k = 0; k <= len; k++) {
      const u = k / len,
        t = a + curl * u,
        d = w * 0.5 + len * u
      const x = cos(t) * d,
        // The flare climbs the trunk before it flattens along the ground.
        y = sin(t) * d * squash - w * 1.5 * (1 - u) ** 3
      const thick = max(1, w * 0.62 * (1 - u) ** 1.1)
      dot(x - thick / 2, y - thick * 0.7, bark[0], thick + 1, thick * 1.5 + 1)
      dot(x - thick / 2, y - thick * 0.7, bark[2], thick, thick * 0.9)
      if (thick > 1.6)
        dot(x, y - thick * 0.7, bark[cos(t) > -0.3 ? 4 : 3], thick * 0.4, 1)
    }
  }
  for (const s of roots) if (sin(s.a) < 0.1) root(s)
  const top = h * 0.93
  for (let y = 2; y > -top; y--) {
    const u = -y / top
    const flare = 1 + 0.75 * max(0, 1 + y / (w * 2.6)) ** 2
    const half = max(1, w * (1 - u) ** 0.8 * flare)
    dot(-half, y, bark[0], half * 2 + 1)
    dot(-half + 1, y, bark[1], half * 2 - 1)
    dot(-half * 0.35, y, bark[2], half * 1.15)
    dot(half * 0.3, y, bark[3], half * 0.5)
  }
  // Long plates of bark, lit from the right like the rest of the wood.
  for (let i = 0; i < h * 0.9; i++) {
    const y = -r(top * 0.75),
      half = w * (1 + y / top) ** 0.8,
      x = (r(2) - 1) * half * 0.85
    const lit = x / half + r(0.7) - 0.35
    line(
      bark[lit > 0.45 ? 5 : lit > 0.1 ? 4 : lit > -0.3 ? 2 : 0],
      x,
      y,
      x + r(2) - 1,
      y - 4 - r(11),
    )
  }
  for (let i = 0; i < 4; i++) {
    const y = -h * (0.13 + r(0.16)),
      d = i % 2 ? 1 : -1,
      l = w * (0.9 + r(1.3))
    line(bark[1], d * w * 0.5, y, d * (w * 0.6 + l), y - 3 + r(7))
    line(bark[3], d * w * 0.5, y - 1, d * (w * 0.6 + l), y - 4 + r(6))
  }
  for (const s of roots) if (sin(s.a) >= 0.1) root(s)
  // Moss and litter bed the base into the grass.
  for (let i = 0; i < 46; i++) {
    const a = r(6.283),
      d = w * (1.3 + r(1.9)),
      x = cos(a) * d,
      y = sin(a) * d * squash + 2
    line(i % 3 ? '3b4a38' : '6c6d48', x, y, x + r(4) - 1, y - 3 - r(6))
  }
}

// A drooping bough, painted from the trunk outwards. Needles hang from the
// spine and only its upper edge catches the sky.
function bough(
  c: C,
  y0: number,
  a: number,
  reach: number,
  tone: number,
  r: ReturnType<typeof random>,
) {
  const { line, dot } = brush(c)
  const dx = cos(a),
    dz = sin(a) * squash
  const drop = reach * (0.24 + r(0.1))
  const bend = (r() - 0.5) * 0.22 * reach
  const at = (u: number) => ({
    x: dx * reach * u - dz * bend * u * (1 - u) * 3,
    y: y0 + dz * reach * u + drop * u * u - reach * 0.07 * sin(u * 3.1),
  })
  const shade = (v: number) => needles[max(0, min(5, floor(v)))]
  for (let k = 3; k <= reach; k += 1.7) {
    const u = k / reach,
      p = at(u)
    // Narrow at the trunk, fullest past the middle, so each frond reads apart.
    const spread =
      reach *
      0.25 *
      min(1, 0.12 + u * 2.1) *
      (1.06 - u * 0.8) *
      (0.55 + r(0.65))
    const light = tone - 1.5 * (1 - u) ** 1.4
    for (const side of [-1, 1]) {
      const sx = -sin(a) * side * spread + dx * spread * 0.7,
        sy = cos(a) * side * spread * squash + spread * 0.55
      line(shade(light - 1.5 + r(1.7)), p.x, p.y + 1, p.x + sx, p.y + sy)
    }
    if (k % 3 < 1.7)
      line(
        shade(light + r(1.5) - 0.2),
        p.x,
        p.y - 1,
        p.x + dx * 5,
        p.y + dz * 5 + 2,
      )
    if (r() < 0.55 + 0.25 * u)
      dot(p.x, p.y - 1, shade(light + 1.2 + dx * 0.7 + r(1.2)), 2 + r(2), 1)
  }
}

export function crown(c: C, h: number, index: number) {
  const { oval } = brush(c),
    r = random(914 + index * 131)
  const width = crownWidth(h) - 10,
    base = crownBase(h)
  const tiers = Math.round(6 + h / 42)
  // Lower whorls first: from above, each one is overlapped by the next.
  for (let k = 0; k < tiers; k++) {
    const t = k / (tiers - 1)
    const y = -base - (h - base - 9) * t ** 0.94
    const reach = (width * (1 - t) ** 0.86 + 5) * (0.9 + r(0.17))
    // The tier above keeps the heart of this one dark.
    for (let i = 0; i < 16; i++) {
      const a = r(6.283),
        d = reach * Math.sqrt(r()) * 0.52
      oval(
        cos(a) * d,
        y + reach * 0.1 + sin(a) * d * squash + d * 0.12,
        reach * (0.08 + r(0.1)),
        reach * (0.05 + r(0.07)),
        needles[r() < 0.7 ? 0 : 1],
      )
    }
    const n = 11 + floor(r(4)),
      turn = r(6.283)
    const ring = Array.from(
      { length: n },
      (_, i) => turn + (i / n) * 6.283 + r(0.3),
    )
      .map((a) => ((a % 6.283) + 6.283) % 6.283)
      .sort((a, b) => sin(a) - sin(b))
    for (const a of ring)
      bough(
        c,
        y,
        a,
        reach * (0.82 + r(0.26)),
        1.35 + t * 0.9 + (sin(a) > 0 ? 0.55 : 0) + cos(a) * 0.4,
        r,
      )
  }
  const { line } = brush(c)
  line(needles[2], 0, -h + 12, 0, -h)
  line(needles[4], 1, -h + 10, 1, -h + 3)
}

export function fern(
  c: C,
  x: number,
  y: number,
  size: number,
  warm: boolean,
  r: ReturnType<typeof random>,
) {
  const { line, dot, oval } = brush(c)
  oval(x - 2, y + 1, size * 0.8, size * 0.3, '141b2866')
  const tones = warm
    ? ['3b2f2c', '6b4c34', '97683d']
    : ['1f2e30', '3a4f3a', '66744a']
  const n = 7
  for (let i = 0; i < n; i++) {
    const a = 3.35 + (i / (n - 1)) * 2.73 + r(0.2) - 0.1
    for (let k = 0; k < size; k++) {
      const u = k / size
      const px = x + cos(a) * k,
        py = y + sin(a) * k * 0.72 + size * 0.42 * u * u
      const leaf = size * 0.24 * sin(u * 3.1 + 0.15)
      if (k % 2 === 0) {
        line(tones[1], px, py, px - leaf * 0.5, py + leaf)
        line(tones[0], px, py, px + leaf * 0.6, py + leaf * 0.8)
      }
      dot(px, py, tones[2])
    }
  }
}
