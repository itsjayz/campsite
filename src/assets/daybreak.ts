import { brush, random } from '../pixels'
import { bounds } from '../trail'
import type { Evening } from '../clock'
import type { Dawn } from '../sunrise'
import type { WorldRenderer } from '../renderer'

const { sin, abs, round, max, min, floor } = Math
type C = CanvasRenderingContext2D
// The sun comes up where the moon went down, over the same reflection.
const sun = 498
const top = { ...bounds, height: 228 }

// A colour part of the way between two others, so nothing changes in a step.
function blend(from: string, to: string, k: number) {
  let out = ''
  for (let i = 0; i < 6; i += 2) {
    const a = parseInt(from.slice(i, i + 2), 16),
      b = parseInt(to.slice(i, i + 2), 16)
    out += round(a + (b - a) * k)
      .toString(16)
      .padStart(2, '0')
  }
  return out
}
function bands(
  c: C,
  colors: string[],
  seed: number,
  clouds: [string, string],
  count: number,
) {
  const r = random(seed)
  const { dot } = brush(c)
  const step = top.height / colors.length
  for (let y = 0; y < top.height; y++) {
    const band = floor(y / step),
      into = y - band * step
    dot(0, y, colors[band], top.width)
    if (band && into < 7)
      for (let x = 0; x < top.width; x += 5)
        if (r(7) > into) dot(x, y, colors[band - 1], 5)
  }
  for (let i = 0; i < count; i++) {
    const x = r(top.width),
      y = 48 + r(125),
      long = 80 + r(120)
    for (let k = 0; k < 38; k++) {
      const u = r(long)
      dot(
        x + u,
        y + 4 * sin(u / 46) + r(7),
        k % 3 ? clouds[0] : clouds[1],
        8 + r(44),
        1 + r(3),
      )
    }
  }
}
// Deep blue overhead, with pink and orange along the peaks.
const firstLight = (c: C) =>
  bands(
    c,
    [
      '1b2850',
      '24335f',
      '30406e',
      '424e7e',
      '5b5f8d',
      '7b7197',
      '9d819c',
      'c2929b',
      'e2a192',
      'f6b184',
      'ffc682',
      'ffdb98',
    ],
    611,
    ['4a42702a', 'ffab8f40'],
    76,
  )
const clearMorning = (c: C) =>
  bands(
    c,
    [
      '4a6fa6',
      '557cb0',
      '6489b8',
      '7899c0',
      '90abc7',
      'aabdcb',
      'c6cccb',
      'e2d6c2',
      'f7ddb4',
      'ffe2a8',
    ],
    507,
    ['fff2d524', 'fffaea2c'],
    58,
  )

// Skies are painted the first time a dawn is asked for, never before.
export function morningSkies(world: WorldRenderer) {
  const early = world.recede(
    world.layer('first-light', -7.8, firstLight, false, top),
  )
  const later = world.recede(
    world.layer('clear-morning', -7.6, clearMorning, false, top),
  )
  return (dawn: Dawn | null) => {
    early.setVisible(!!dawn && dawn.day < 1).setAlpha(dawn?.glow ?? 0)
    later.setVisible(!!dawn && dawn.day > 0).setAlpha(dawn?.day ?? 0)
  }
}

// Behind the range: the glow under the horizon, then the disc itself.
export function risingSun(c: C, dawn: Dawn) {
  const { oval } = brush(c)
  const y = -88 - 98 * dawn.sun
  const glow = (h: number, r: number, wide: number, tone: string, a: number) => {
    if (a <= 0) return
    c.save()
    c.translate(sun, h)
    c.scale(wide, 1)
    const g = c.createRadialGradient(0, 0, 0, 0, 0, r)
    g.addColorStop(0, '#' + tone)
    g.addColorStop(0.35, '#' + tone + '88')
    g.addColorStop(1, '#' + tone + '00')
    c.globalAlpha = a
    c.fillStyle = g
    c.fillRect(-r, -r, 2 * r, 2 * r)
    c.restore()
  }
  glow(-126, 132, 3.3, 'ff9d6c', 0.6 * dawn.glow * (1 - 0.8 * dawn.day))
  glow(y, 118, 1.25, 'ffd594', dawn.sun * (0.72 - 0.22 * dawn.day))
  if (dawn.sun <= 0) return
  c.globalAlpha = 1
  oval(sun, y, 18, 18, 'ffe3a03c')
  oval(sun, y, 16, 16, blend('ffc878', 'ffe7a8', dawn.sun))
  oval(sun, y - 1, 14, 14, blend('ffe09c', 'fff9d6', dawn.sun))
}

// The snow of the painted range, read back once and turned to rose and gold.
const snowline = { y: -238, height: 184 }
// A strip at a time while the sky is still dark, so no frame is held up.
const strip = 110
function alpenglow(world: WorldRenderer, sheet: HTMLCanvasElement, x: number) {
  const range = world.canvas('range', bounds.width, bounds.height)
  const copy = document.createElement('canvas')
  copy.width = strip
  copy.height = snowline.height
  const c = copy.getContext('2d', { willReadFrequently: true })!
  c.drawImage(range.canvas, -x, bounds.y - snowline.y)
  const from = c.getImageData(0, 0, strip, snowline.height)
  const d = from.data
  for (let i = 0; i < d.length; i += 4) {
    if (!d[i + 3]) continue
    const lum = (d[i] * 0.35 + d[i + 1] * 0.5 + d[i + 2] * 0.15) / 255
    // Mist and forest at the foot of the range stay in shade.
    const row = floor(i / 4 / strip) / snowline.height
    const high = 1 - max(0, min(1, (row - 0.62) / 0.3))
    const snow = max(0, min(1, (lum - 0.42) / 0.3))
    const rock = 0.2 + 0.24 * min(1, lum / 0.4)
    d[i] = 255
    d[i + 1] = round(140 + 72 * snow)
    d[i + 2] = round(104 + 48 * snow)
    d[i + 3] = round(255 * high * (rock + (0.8 - rock) * snow))
  }
  sheet.getContext('2d')!.putImageData(from, x, 0)
}

export const flight = { from: 40, to: 66 }
const birds = Array.from({ length: 9 }, (_, i) => {
  const r = random(90 + i * 7)
  const side = i % 2 ? 1 : -1,
    rank = Math.ceil(i / 2)
  return { x: -rank * 15 - r(5), y: side * rank * 6 + r(4), beat: r(6) }
})
function flock(c: C, t: number, age: number, left: number, right: number) {
  const f = (age - flight.from) / (flight.to - flight.from)
  if (f < 0 || f > 1) return
  const { line, dot } = brush(c)
  const x = left - 20 + (right - left + 130) * f,
    y = -104 - 46 * sin(f * 2.4) + 5 * sin(t * 0.7)
  for (const b of birds) {
    const u = round(x + b.x),
      v = round(y + b.y + 2 * sin(t * 1.3 + b.beat))
    const wing = round(3 * sin(t * 8.5 + b.beat))
    line('2a2d44', u - 6, v - wing, u - 2, v - 1, u, v)
    line('2a2d44', u, v, u + 2, v - 1, u + 6, v - wing)
    dot(u - 1, v, '1d2036', 4, 2)
  }
}

const water = -46
const puffs = Array.from({ length: 74 }, (_, i) => {
  const r = random(2200 + i * 31)
  return {
    x: r(1),
    y: water - 20 + r(52),
    w: 60 + r(130),
    h: 2 + r(5),
    speed: 3 + r(7),
    beat: r(6.28),
  }
})
// Between the range and the near hill: lit peaks, the gold path, drifting
// mist and the first birds.
export function daybreak(world: WorldRenderer, clock: Evening) {
  let peaks: HTMLCanvasElement | undefined,
    lit = 0
  const rows = { y: -240, height: 420 }
  world.viewLayer(
    'daybreak',
    -5.5,
    (c, t) => {
      const dawn = clock.dawn!
      const { dot, oval } = brush(c)
      const left = -c.getTransform().e,
        width = c.canvas.width,
        right = left + width
      if (!peaks) {
        peaks = document.createElement('canvas')
        peaks.width = bounds.width
        peaks.height = snowline.height
      }
      if (lit < bounds.width) {
        alpenglow(world, peaks, lit)
        lit += strip
      }
      if (dawn.peaks > 0) {
        // The light walks down from the summits.
        const edge = snowline.y + 30 + dawn.peaks * (snowline.height + 10)
        c.globalAlpha = 0.95 - 0.52 * dawn.day
        c.drawImage(
          peaks,
          left - bounds.x,
          0,
          width,
          snowline.height,
          left,
          snowline.y,
          width,
          snowline.height,
        )
        c.globalCompositeOperation = 'destination-in'
        c.globalAlpha = 1
        const fall = c.createLinearGradient(0, edge - 46, 0, edge)
        fall.addColorStop(0, '#000')
        fall.addColorStop(1, '#0000')
        c.fillStyle = fall
        c.fillRect(left, rows.y, width, rows.height)
        c.globalCompositeOperation = 'source-over'
      }
      // The water takes its colour from the sky.
      const tint = c.createLinearGradient(0, water, 0, rows.y + rows.height)
      tint.addColorStop(0, '#' + blend('f6a98c', 'c3d6dd', dawn.day))
      tint.addColorStop(0.35, '#' + blend('a9a3bf', '7fa9cb', dawn.day))
      tint.addColorStop(1, '#7f95bd00')
      c.globalAlpha = 0.5 * dawn.glow
      c.fillStyle = tint
      c.fillRect(left, water, width, rows.y + rows.height - water)
      if (dawn.sun > 0) {
        const r = random(4471)
        for (let j = 0; j < 210; j++) {
          const y = r(120),
            spread = 14 + y * 0.8
          const x = (r() - r()) * spread
          const wave = sin(t * (0.8 + r(1.3)) + j)
          const near = 1 - abs(x) / spread
          c.globalAlpha = dawn.sun * (0.35 + 0.5 * near) * (0.62 + 0.38 * wave)
          dot(
            sun + x + wave * 3 - 5,
            water + y,
            near > 0.62 ? 'fff0b8' : near > 0.3 ? 'ffcf82' : 'f7a868',
            4 + r(9 + y * 0.12) + wave * 2,
            1 + (y > 34 ? 1 : 0),
          )
        }
      }
      if (dawn.mist > 0) {
        const tone = blend(
          blend('b9c6df', 'f3cdc8', dawn.glow),
          'fff0dc',
          dawn.day,
        )
        for (const p of puffs) {
          const span = width + 420
          const drift = p.x * span + t * p.speed
          const x = left - 210 + ((((drift - left) % span) + span) % span)
          c.globalAlpha = dawn.mist * (0.12 + 0.05 * sin(t * 0.5 + p.beat))
          // The mist lifts off the lake as it thins.
          const y = p.y - 10 * dawn.day
          oval(x, y, p.w, p.h, tone)
          oval(x + 14, y - 2, p.w * 0.6, p.h * 0.7, tone)
        }
      }
      c.globalAlpha = 1
      flock(c, t, dawn.age, left, right)
    },
    () => !!clock.dawn,
    rows,
  )
}
