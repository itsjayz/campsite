import { brush, random } from '../pixels'
import type { Ink } from '../raster'
import { motorcycle } from './trailside'
import { ramp, type Arrival } from '../arrival'

const { sin, cos, round } = Math

// A rutted dirt road, level with the pull-off, carried past the cliff edge on
// a low embankment. Painted in plan coordinates.
export function gravelRoad(c: Ink) {
  const { dot, line, oval } = brush(c),
    r = random(1717)
  const earth = ['4b4040', '5c4d48', '6d5a4e', '7e6856', '90765d', 'a58a68']
  const at = (x: number) => {
    let i = 0
    while (i < ramp.length - 2 && x < ramp[i + 1][0]) i++
    const [a, b] = ramp[i],
      [u, v] = ramp[i + 1]
    return b + ((v - b) * (a - x)) / (a - u) + 2.5 * sin(x / 47)
  }
  // Tyre tracks thin out and spread into the loose gravel of the pull-off.
  const fade = (x: number) => Math.min(1, Math.max(0, (x - 470) / 215)) ** 1.6
  for (let x = 1260; x > 480; x -= 2) {
    const y = at(x)
    c.globalAlpha = x > 685 ? 1 : fade(x) ** 2 * 0.5
    if (x > 925) dot(x, y + 12, '232734', 2, 46 + r(9))
    oval(x, y, 9, 19 + 2 * sin(x / 31), '3c363d')
  }
  for (let x = 1260; x > 480; x -= 2) {
    c.globalAlpha = fade(x)
    const y = at(x),
      w = 16 + 2 * sin(x / 31)
    for (let k = -w; k < w; k += 2) {
      const rut = Math.min(Math.abs(k - 6), Math.abs(k + 5))
      const v = 3.3 + r(1.5) - (rut < 2.5 ? 2.1 : 0) - (Math.abs(k) / w) * 1.2
      dot(x, y + k, earth[Math.max(0, Math.min(5, Math.floor(v)))], 2 + r(5), 2)
    }
    if (r() < 0.3) dot(x, y + r(26) - 13, 'c0a47c88', 1 + r(2))
  }
  c.globalAlpha = 1
  // Stones and loose earth break the clean edges of the wheel ruts.
  for (let i = 0; i < 1500; i++) {
    const x = 640 + r(600),
      y = at(x) + r(34) - 17
    dot(x, y, earth[Math.floor(r(6))] + 'b0', 2 + r(9), 1 + r(2))
  }
  for (let i = 0; i < 900; i++) {
    const x = 640 + r(560),
      side = r() < 0.5 ? -1 : 1
    const y = at(x) + side * (14 + r(7))
    const tone = r() < 0.5 ? '5c6152' : '747254'
    line(tone, x, y, x + r(4), y - 4 - r(7))
  }
}

// Rider seated on the motorcycle, the dog on the rear rack. Facing left.
export function riding(c: CanvasRenderingContext2D, t: number, a: Arrival) {
  const { dot, line, oval, poly } = brush(c)
  const ink = '141825'
  // The headlamp throws a soft pool on the gravel ahead.
  if (a.lamp > 0.01) {
    c.save()
    c.globalAlpha = 0.5 * a.lamp
    poly('ffe2a61c', -40, -37, -150, -20, -158, 2, -44, -30)
    oval(-104, -4, 52, 9, 'ffe6a816')
    oval(-80, -5, 30, 6, 'ffeec022')
    c.restore()
  }
  const pace = a.speed / 230
  // Springs carry the frame over bumps while both tyres stay on the road.
  const bump =
    pace * 1.4 * (sin(a.travelled / 13) + 0.6 * sin(a.travelled / 5.3))
  const idle = a.idling ? +(sin(t * 47) > 0.3) * 0.6 : 0
  const pitch = -0.045 * a.dive
  oval(0, 2, 50, 7, '14151e88')
  c.save()
  c.translate(0, bump + idle + a.onStand)
  // Weight pivots about the front axle under braking.
  c.translate(-33, -12)
  c.rotate(pitch)
  c.translate(33, 12)
  motorcycle(c)
  c.restore()
  for (const x of [-33, 31]) {
    oval(x, -12, 16, 15, '12131c')
    oval(x, -12, 13, 12, '6b6872')
    oval(x, -12, 11, 11, '282633')
    if (pace > 0.35) {
      // Spokes blur into a disc at speed, with one glint going round.
      oval(x, -12, 10, 10, '4c4a55')
      oval(x, -12, 6, 6, '3a3843')
      const k = a.wheel
      line(
        '8d8892',
        x + 5 * cos(k),
        -12 + 5 * sin(k),
        x + 10 * cos(k),
        -12 + 10 * sin(k),
      )
    } else
      for (let i = 0; i < 9; i++) {
        const k = a.wheel + (6.283 * i) / 9
        line('85808a', x, -12, x + 10 * cos(k), -12 + 10 * sin(k))
      }
    oval(x, -12, 4, 4, 'ac9c85')
    dot(x - 11, -24, '3b3a47', 23, 2)
  }
  if (pace > 0.05) {
    // Dust hangs behind the rear tyre and thins as the bike slows.
    const r = random(Math.floor(t * 15))
    for (let i = 0; i < 16 * pace; i++) {
      const d = r(1)
      oval(
        46 + d * 34,
        -3 - r(4) - d * 9,
        2 + d * 6,
        1 + d * 4,
        'b79c7a' + (d < 0.5 ? '40' : '22'),
      )
    }
  }
  c.save()
  c.translate(0, bump * 0.6 + idle)
  c.translate(-33, -12)
  c.rotate(pitch * 1.25)
  c.translate(33, 12)
  if (a.dogOn) {
    // Dog sitting upright on the rack, ears up, facing the road.
    const gold = 'd28543',
      cream = 'ffe1a4',
      shade = '522b26',
      rust = '994826'
    oval(28, -38, 9, 7, shade)
    oval(28, -40, 8, 6, gold)
    oval(25, -38, 4, 5, cream)
    dot(31, -36, rust, 4, 3)
    oval(23, -50, 6, 6, rust)
    oval(23, -51, 5, 5, gold)
    oval(19, -48, 4, 3, cream)
    dot(16, -49, '1b1521', 2, 2)
    dot(21, -53, '181722', 2, 2)
    const ear = sin(t * 0.9) > 0.94 ? 1 : 0
    for (const d of [-1, 1]) {
      const u = 23 + d * 4
      poly(shade, u - 3, -54, u + d * 2, -63 + ear, u + 3, -54)
      poly(gold, u - 2, -54, u + d * 2, -61 + ear, u + 2, -54)
    }
    dot(19, -45, '27606a', 9, 2)
    for (let j = 0; j < 4; j++)
      oval(
        37 + j + round(sin(t * 6) * 1.5),
        -37 - j * 2,
        2,
        2,
        j < 2 ? gold : cream,
      )
  }
  if (a.riderOn) {
    const u = a.swing,
      settle = a.settle
    const shift = -2 * a.rise - 10 * settle
    const drop = -4 * a.rise + 37 * settle + 2 * sin(settle * Math.PI)
    if (u > 0) {
      // Hip follows the weight transfer. The near boot stays planted while
      // the other leg clears the rack and swings down on this side.
      const hipX = 8 + shift,
        hipY = -36 + drop
      const leg = (kx: number, ky: number, x: number, y: number) => {
        for (let j = -3; j <= 3; j++)
          line(ink, hipX + j, hipY, kx + j, ky, x + j, y)
        line('414158', hipX + 1, hipY, kx + 1, ky, x + 1, y)
        oval(x - 1, y, 5, 3, ink)
        dot(x - 5, y - 2, '804b36', 8, 3)
        dot(x - 6, y + 1, 'be8a56', 8)
      }
      const arc = sin(Math.PI * u)
      leg(
        hipX + arc * 17 - 4 * settle,
        hipY + 12 - arc * 13,
        6 + arc * 29 - 15 * settle,
        -14 - arc * 37 + 25 * settle,
      )
      leg(2 - 3 * settle, hipY * 0.52 + 4 * settle, -settle, -2 + 13 * settle)
      oval(-4, 14, 16 * settle, 4, '17172966')
    } else if (a.footDown) {
      // Boot planted beside the bike as it comes to rest.
      poly(ink, 13, -40, 4, -40, 0, -26, -1, -3, 5, -3, 7, -24, 14, -34)
      line('414158', 6, -38, 3, -25, 1, -6)
      oval(0, -2, 6, 3, ink)
      dot(-5, -4, '804b36', 9, 3)
      dot(-6, -1, 'be8a56', 9)
    } else {
      // Thigh along the seat, shin down to the peg.
      poly(ink, 12, -40, 2, -38, -6, -33, -8, -28, -2, -27, 4, -32, 14, -34)
      poly(ink, -8, -31, -2, -29, -1, -16, -6, -15)
      line('414158', 10, -38, 0, -35, -5, -31, -4, -18)
      oval(-5, -14, 5, 3, ink)
      dot(-9, -16, '804b36', 7, 3)
      dot(-9, -14, 'be8a56', 7)
    }
    c.translate(shift, drop)
    // Pack on the back, then the jacket leaning into the bars.
    oval(14, -50, 7, 9, '40272a')
    dot(9, -56, '824831', 10, 11)
    dot(10, -51, 'af6538', 7, 5)
    if (settle > 0.2) {
      dot(10, -58, '565b50', 16 * settle, 5)
      line('b29970', 10, -57, 10 + 16 * settle, -57)
    }
    poly('12273a', 14, -36, 3, -37, -2, -51, 1, -60, 10, -60, 14, -49)
    poly('21546a', 12, -38, 4, -38, 0, -51, 3, -58, 9, -58, 12, -49)
    for (let i = 0; i < 2; i++) line('163949', 2, -42 - 6 * i, 12, -42 - 6 * i)
    // Let go of the grip as the second boot finds the ground.
    if (u > 0) {
      const x = (-23 - shift) * (1 - settle) + 3 * settle
      const y = (-48 - drop) * (1 - settle) - 39 * settle
      const elbowX = (3 + x) / 2 - 3,
        elbowY = (y - 57) / 2 + 5
      for (let j = -3; j <= 3; j++)
        line('132839', 3 + j, -57, elbowX + j, elbowY, x + j, y)
      line('43808a', 2, -57, elbowX - 2, elbowY, x - 2, y)
      oval(x, y, 3, 3, '995e43')
    } else {
      poly(
        '132839',
        1,
        -57,
        6,
        -56,
        -6,
        -50,
        -22,
        -49,
        -23,
        -45,
        -8,
        -46,
        -2,
        -50,
      )
      line('43808a', 3, -56, -6, -51, -21, -48)
      oval(-23, -48, 3, 3, '995e43')
    }
    // Head, knit cap and the light along the cheek.
    oval(1, -66, 7, 7, ink)
    oval(-2, -65, 4, 5, '6c3831')
    dot(-5, -66, 'd7905c', 2, 4)
    oval(2, -61, 8, 3, '662e39')
    oval(1, -71, 7, 6, '232a40')
    dot(-6, -71, '38435b', 15, 4)
    line('c5b899', -6, -70, 1, -69, 8, -70)
    line('6f8092', -5, -74, -2, -77, 4, -77)
  }
  c.restore()
}
