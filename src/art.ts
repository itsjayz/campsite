import { brush, random } from './pixels'
import { Raster, type Ink } from './raster'

const { sin, cos, abs, floor, exp } = Math
const moon = 498
// Perturb sample coordinates, never the projection or the finished image.
function warp(x: number, y: number) {
  return (
    x +
    14 * sin(x / 53 + y / 19) +
    5 * sin(x / 17 + cos(y / 12)) +
    2 * cos(x / 5 + y / 8)
  )
}
function haze(
  c: Ink,
  left: number,
  width: number,
  depth: number,
) {
  // Approximate single scattering, with denser air near the valley floor.
  if (c instanceof Raster) {
    const stops = [0, 0.4, 0.7, 1]
    const alpha = stops.map((f) => 1 - exp(-depth * (0.12 + f * f * 0.86)))
    c.veil(left, -225, width, 200, [157, 183, 211], (y) => {
      const f = Math.min(1, (y + 225) / 155)
      const i = f < 0.4 ? 0 : f < 0.7 ? 1 : 2
      const u = (f - stops[i]) / (stops[i + 1] - stops[i])
      return alpha[i] + (alpha[i + 1] - alpha[i]) * u
    })
    return
  }
  c.save()
  c.globalCompositeOperation = 'source-atop'
  const g = c.createLinearGradient(0, -225, 0, -70)
  for (const f of [0, 0.4, 0.7, 1]) {
    const alpha = 1 - exp(-depth * (0.12 + f * f * 0.86))
    g.addColorStop(f, 'rgba(157,183,211,' + alpha + ')')
  }
  c.fillStyle = g
  c.fillRect(left, -225, width, 200)
  c.restore()
}
// One continuous painted backdrop, anchored to the northern rim at y=0.
export function sky(
  c: Ink,
  left: number,
  width: number,
  stars: Ink = c,
) {
  const { dot, oval } = brush(c),
    r = random(7283)
  const sky = [
    '0f162d',
    '101831',
    '131c35',
    '192441',
    '1e294a',
    '242f52',
    '2b365b',
    '343f67',
    '42486f',
    '525279',
    '645d82',
    '786989',
    '897690',
  ]
  const right = left + width
  dot(left, -320, '0c1329', width, 70)
  const st = brush(stars)
  const high = random(863)
  for (let i = 0; i < 770; i++) {
    const x = left + high(width),
      y = high(70) - 320
    st.dot(x, y, i % 5 ? 'bed7ff87' : 'fffbea', i % 6 ? 1 : 2, i % 6 ? 1 : 2)
  }
  for (let y = 0; y < 156; y++) {
    const k = Math.floor(y / 12)
    dot(left, y - 250, sky[k], width)
    if (k && y % 12 < 4)
      for (let x = left; x < right; x += 6)
        if (r(4) > y % 12) dot(x, y - 250, sky[k - 1], 6)
  }
  for (let i = 0; i < 1950; i++) {
    const x = left + r(width),
      y = r(132) - 250
    const col = r() < 0.4 ? 'b3d3ff' : 'f7f2eb'
    if (i % 40 === 0) {
      st.oval(x, y, 4, 4, '97c7ff1a')
      st.line('b5d4f883', x - 2, y, x + 2, y)
      st.line('b5d4f883', x, y - 2, x, y + 2)
    }
    st.dot(
      x,
      y,
      col + ['68', 'af', '6c', 'fa'][i % 4],
      i % 6 === 0 ? 2 : 1,
      i % 6 === 0 ? 2 : 1,
    )
  }
  for (let i = 0; i < 45; i++) {
    const x = left + r(width),
      y = -194 + r(62)
    for (let j = 0; j < 35; j++) {
      const u = r(138)
      dot(x + u, y + sin(u / 42) * 6 + r(6), 'abb1d318', r(55), 1 + r(2))
    }
  }
  for (let i = 92; i > 14; i -= 3)
    oval(
      moon,
      -207,
      i,
      i,
      i > 62 ? 'acdaff02' : i > 38 ? 'acdaff04' : 'acdaff08',
    )
  oval(moon, -207, 16, 16, 'd6ebff')
  oval(moon, -208, 15, 15, 'fffbe6')
  for (let i = 0; i < 23; i++)
    oval(moon + r(17) - 9, -211 + r(18) - 9, r(4), r(3), 'c9d7e539')

  return r
}

export function wilderness(
  c: Ink,
  left: number,
  width: number,
  r = sky(c, left, width),
) {
  const { dot, line, oval, poly } = brush(c)
  const right = left + width
  // Folded ranges with broken snow lines and a shaded eastern face.
  for (let x = left; x < right; x++) {
    const u = warp(x, -134)
    const y = -134 + sin(u / 47) * 13 + sin(u / 13) * 5 + sin(u / 6) * 2 + r(3)
    dot(x, y, '505878', 1, -y)
  }
  haze(c, left, width, 0.67)
  for (const [a, h, w] of [
    [-690, 95, 230],
    [-375, 104, 255],
    [-168, 54, 199],
    [26, 70, 163],
    [197, 134, 271],
    [358, 58, 140],
    [712, 79, 242],
    [891, 122, 218],
    [1164, 104, 252],
    [1450, 145, 244],
    [1710, 100, 179],
    [2010, 126, 236],
    [-940, 112, 214],
  ]) {
    const summit = -75 - h
    const crest = (x: number) => {
      const u = warp(x, summit)
      const t = (u - a) / w
      return (
        summit +
        h * abs(t) * (t > 0 ? 1.22 : 0.91) +
        Math.min(1, abs(t) * 8) *
          (sin(u / 12) * 4 + cos(u / 4) * 2 + sin(u / 31) * 6)
      )
    }
    let rough = 0
    for (let x = a - w; x <= a + w; x++) {
      const u = warp(x, summit),
        t = (u - a) / w,
        k = abs(t)
      rough = rough * 0.81 + r(3) - 1.5
      const y = crest(x) + rough
      const slope = abs(crest(x + 4) - crest(x - 4)) / 8
      const up = 1 / Math.sqrt(1 + slope * slope)
      const ridge = sin(u / 13) * 8 + sin(u / 5) * 3
      const shade = t > 0.03 + ridge * 0.003
      const flank = sin(x / 11) + cos(x / 19) + sin(x / 5) * 0.36
      dot(x, y, shade ? '293754' : flank > 0 ? '435678' : '3c5072', 2, 1 - y)
      if (abs(t) < 0.27 && t < 0.14) {
        const v = summit + Math.max(0, (a - x) * 1.38) + 22 + flank * 6
        if (v > y) dot(x, v, '2c405f', 2, Math.max(0, -v))
      }
      if (shade && flank > 0.1)
        dot(x, y, '374b6e', 2, Math.max(1, (-y - 75) * flank * 0.49))
      const snow = Math.max(
        0,
        ((h - 24) * (0.44 - k * 0.69) + ridge + sin(x * 0.54) * 3 + r(4)) *
          Math.max(0.06, Math.min(1, (up - 0.38) * 1.8)),
      )
      if (snow > 0) dot(x, y, shade ? '7893b6' : 'c0d5e5', 2, snow)
      if (x % 4 === 0) {
        const l = 15 + r(34),
          d = t > 0.08 ? 1 : -1
        poly(
          shade ? '1b2c495c' : '293c5c69',
          x,
          y + snow * 0.45,
          x + d * l,
          y + snow + l,
          x + 6,
          y + snow,
        )
      }
      if (!shade && snow > 1) dot(x, y, 'edf3ff', 2, r(4) + 1)
    }
    const veins = random(3208 + a)
    for (let j = 0; j < 36; j++) {
      const f = 0.05 + veins(0.41)
      const x = a + w * f,
        y = summit + h * (1.22 * f + 0.14 + veins(0.22))
      const l = veins(0.19) * w
      poly(
        j % 4 ? '1a29444c' : '849fc149',
        x,
        y,
        x + l,
        y + l * 0.86,
        x + l * 0.4,
        y + l * 0.64,
      )
      line(
        '98b3d240',
        x,
        y,
        x + l * 0.64,
        y + l * 0.43,
        x + l * 0.77,
        y + l * 0.65,
      )
    }
  }
  haze(c, left, width, 0.35)
  for (let x = left; x < right; x++) {
    const u = warp(x, -103)
    const y = -103 + sin(u / 60) * 9 + sin(u / 29) * 6 + sin(u / 7) * 2 + r(2)
    dot(x, y, '374967', 2, -y)
  }
  for (let i = 0; i < 950; i++) {
    const x = left + r(width),
      y = -102 + sin(x / 108) * 6 + r(29)
    oval(x, y, 16 + r(102), 1 + r(5), 'a1bdd015')
  }
  haze(c, left, width, 0.18)
  // Dense conifer silhouettes, separated by ribbons of low mist.
  for (let layer = 0; layer < 3; layer++) {
    const col = ['334963', '253b52', '162e40'][layer]
    for (let x = left; x < right; x += 2) {
      const y = -82 + layer * 11 + sin(x / 99 + layer) * 8 + cos(x / 54) * 4
      const h = 3 + r(6 + layer * 3)
      dot(x, y, col, 3, 40)
      poly(col, x - h * 0.26, y + 2, x, y - h, x + h * 0.26, y + 2)
    }
    for (let i = 0; i < 140; i++)
      oval(
        left + r(width),
        -70 + layer * 10 + r(10),
        r(100),
        2 + r(3),
        '8fafc51f',
      )
  }
  // Ripples brighten only in the path of the moon.
  dot(left, -46, '1d304b', width, 2240)
  for (let y = -46; y < 90; y++) {
    const v = y + 46
    dot(
      left,
      y,
      ['415979', '385170', '314964', '2b415f', '243954', '20344f'][
        Math.min(5, floor(v / 15))
      ],
      width,
    )
    for (let i = 0; i < 49; i++)
      dot(left + r(width), y, i % 2 ? '96b3cc42' : '18294170', r(38))
    const span = 28 + v * 0.88
    for (let j = 0; j < 13; j++) {
      const dx = (r() - r()) * span
      const light = exp((-abs(dx) / span) * 3) * (0.8 + 0.26 * sin(y * 1.17))
      dot(
        moon + dx - 6,
        y,
        light > 0.64 ? 'e6f3ffce' : light > 0.32 ? 'a3d9f49f' : '8daed658',
        r(9 + v * 0.14),
      )
    }
  }
  for (let i = 0; i < 5700; i++) {
    const x = left + r(width),
      y = 90 + r(2070)
    if (x < 90 || x > 1100) dot(x, y, '7089ab45', r(26))
  }
  // Wooded headland along the far western shore.
  for (let y = -38; y < 2130; y++) {
    const x =
      -1010 +
      Math.min(0, y - 180) * 1.5 +
      72 * sin(y / 181) +
      42 * cos(y / 63) +
      sin(y / 9) * 8
    dot(left, y, '142638', x - left)
    if (y % 2 === 0) {
      const u = x - r(136),
        h = 5 + r(24)
      poly('1b3041', u - 5, y, u, y - h, u + 5, y)
      line('354b58', u, y - h, u + 3, y - 5)
    }
  }
}

// Retain the same painting for the archived camera experiment.
export function paint(c: CanvasRenderingContext2D) {
  c.save()
  c.scale(0.56, 0.56)
  c.translate(180, 250)
  wilderness(c, -180, 1144)
  c.restore()
}

// Animate a few broken highlights within the fixed moon path.
export function ripples(c: CanvasRenderingContext2D, t: number) {
  const { dot } = brush(c),
    r = random(827)
  for (let j = 0; j < 89; j++) {
    const y = r(44),
      x = (r() - r()) * (23 + y * 0.87)
    const phase = sin(t * (0.9 + r(1.2)) + j)
    dot(
      88 + x + phase * 4,
      y,
      phase > 0 ? 'daf2ff96' : '20395980',
      3 + abs(phase) * r(12),
      1,
    )
  }
}
export const reflection = { x: moon - 88, y: -44, width: 176, height: 44 }
