import { random } from './pixels.ts'
import { duration } from './clock.ts'

const palette = [
  ['ffb563', 'ffda88', 'fff7cf'],
  ['ff6761', 'ffa281', 'ffeac7'],
  ['70ccd8', 'a4ebdf', 'fff9d8'],
  ['c399fa', 'ffc4e3', 'fff1de'],
  ['faa151', 'ffca66', 'fff4bd'],
]
// Absolute times allow a late arrival to see a shell partway through its flight.
function score() {
  const r = random(3141)
  const shots: {
    at: number
    x: number
    y: number
    radius: number
    style: number
    seed: number
    delay: number
  }[] = []
  function add(
    at: number,
    x: number,
    y: number,
    radius: number,
    style: number,
  ) {
    shots.push({
      at,
      x,
      y,
      radius,
      style,
      seed: Math.floor(r(100000)),
      delay: 1.05 + r(0.73),
    })
  }
  // Four parallax-adjusted sight lines. Chrysanthemums, double rings,
  // drooping willows and a gold curtain.
  const lanes = [-170, 310, 708, 1140]
  for (let movement = 0; movement < 5; movement++) {
    const gap = [6, 5, 7, 4.8, 4][movement]
    for (let beat = 0; beat * gap < (movement === 4 ? 40 : 58); beat++) {
      const time = movement * 60 + beat * gap
      const pattern = (beat + movement) % 4
      lanes.forEach((lane, i) => {
        const x = lane + r(178) - 89
        const at = time + (pattern === 2 ? i * 0.51 : r(0.46))
        const tone = (movement + i + beat) % 5
        const y = -215 - r(22)
        if (time > 0) add(at, x, y, 41 + r(17), pattern === 3 ? 0 : tone)
        if (pattern === 1 || movement === 4)
          add(at + 0.14, x, y, 23, (tone + 2) % 5)
        if (pattern === 2 || movement >= 3)
          add(at + 1.22, x + (i % 2 ? 86 : -86), -186 - r(16), 29 + r(9), 4)
      })
    }
  }
  for (let i = 0; i < 17; i++) {
    const x = -330 + i * 104
    add(280 + i * 0.38, x, -192 - 24 * Math.sin(i * 0.65), 32, i % 5)
    add(287 + i * 0.28, 1334 - i * 104, -208 - r(20), 44, 3)
    add(293 + i * 0.24, x, -215 - r(18), 50 + r(13), 0)
  }
  add(0, 302, -234, 52, 0)
  add(0.35, 838, -227, 49, 1)
  add(0.86, 379, -172, 24, 1)
  add(1.1, 91, -190, 33, 2)
  add(1.68, 1015, -179, 31, 0)
  add(2.18, -14, -172, 22, 1)
  add(2.64, 695, -171, 23, 2)
  // Midnight over the western point and the eastern bluff.
  add(0.22, -452, -232, 50, 3)
  add(0.61, 1574, -229, 49, 2)
  add(1.42, -590, -184, 26, 0)
  add(1.9, 1690, -178, 27, 4)
  return shots.sort((a, b) => a.at - b.at)
}
export const shells = score()
type Shell = Pick<
  (typeof shells)[number],
  'x' | 'y' | 'radius' | 'style' | 'seed'
>
const { round, min, max, sin, cos, exp } = Math
function bloom(
  c: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  color: string,
  alpha: number,
) {
  const g = c.createRadialGradient(x, y, 0, x, y, r)
  g.addColorStop(0, '#' + color)
  g.addColorStop(0.34, '#' + color + '71')
  g.addColorStop(1, '#' + color + '00')
  c.fillStyle = g
  c.globalAlpha = alpha
  c.fillRect(x - r, y - r, 2 * r, 2 * r)
}
export function shell(c: CanvasRenderingContext2D, s: Shell, t: number) {
  const [ember, mid, white] = palette[s.style]
  const rand = random(s.seed)
  const spark = (x: number, y: number, color: string, a: number, size = 2) => {
    c.fillStyle = '#' + color
    c.globalAlpha = min(1, max(0, a))
    c.fillRect(round(x), round(y), size, size)
  }
  if (t < 0.35) {
    const d = max(-t, 0)
    const x = s.x - 18 * d,
      y = s.y + 62 * d + 51 * d * d
    for (let j = 0; j < 21; j++) {
      const f = j / 21
      spark(
        x - f * 9 + sin(j * 93 + s.x) * 1.5,
        y + f * (33 + 48 * d),
        mid,
        (1 - f) * (0.35 - t) * 1.4,
        1,
      )
    }
    if (t < 0) {
      bloom(c, x, y, 8, ember, 0.48)
      spark(x, y, white, 1, 2)
    }
    if (t < 0) return
  }
  const flash = exp(-t * 7)
  const fade = min(1, (2.95 - t) * 0.8)
  bloom(c, s.x, s.y, s.radius * 1.83, ember, 0.23 * fade + 0.37 * flash)
  if (t < 0.6) bloom(c, s.x, s.y, 21, white, flash)
  const willow = s.style === 0 || s.style === 4
  const count = round(s.radius * 1.42)
  for (let i = 0; i < count; i++) {
    const a = ((i + rand(0.67)) * 6.283) / count
    const outer = i % 4 !== 0
    // A narrow ring and a colour-changing inner core for peony shells.
    const ring = s.style === 2 || s.style === 3
    const speed =
      s.radius *
      (ring
        ? (outer ? 0.98 : 0.49) + rand(0.045)
        : outer
          ? 0.71 + rand(0.37)
          : 0.29 + rand(0.29))
    const vx = cos(a) * speed,
      vy = sin(a) * speed
    const life = (willow ? 1.46 : 1.04) + rand(willow ? 1.27 : 1.03)
    if (t > life) continue
    const alpha = min(1, (life - t) * 1.75)
    const bright = alpha * (t < 0.82 ? 1 : 0.62 + 0.38 * cos(t * 17 + i * 67))
    const trail = willow ? 17 : 8
    for (let k = trail; k >= 0; k--) {
      const age = t - k * 0.034
      if (age < 0) continue
      const f = 1 - exp(-age * 2.26)
      const drift = age * age
      const x = s.x + vx * f + drift * 2.8
      const y = s.y + vy * f + drift * (willow ? 8.6 : 6.5)
      if (k === 0) {
        spark(x - 1, y - 1, ember, bright * 0.25, 4)
        spark(x, y, t < 0.35 || i % 4 === 0 ? white : mid, bright, 2)
        if (outer && i % 7 === 0 && t > 0.3 && bright > 0.84)
          spark(x - 1, y, white, 0.68, 3)
      } else if (t < 0.8 || sin(k * 91 + i * 11) > -0.2) {
        spark(
          x,
          y,
          k > 3 ? ember : mid,
          alpha * (1 - k / (trail + 1)) * (t > 0.9 ? 0.52 : 0.82),
          k < 6 || i % 3 === 0 ? 2 : 1,
        )
      }
    }
  }
}
// Light from the open sky on the ground: colour and strength of recent bursts.
export function skyFlash(seconds: number): [number, number, number] {
  const sum: [number, number, number] = [0, 0, 0]
  for (const s of shells) {
    const age = seconds - s.at
    if (age < 0) break
    if (age > 2.4) continue
    const a = (s.radius / 55) * exp(-age * 2.1) * min(1, age * 12) * 0.34
    const hex = palette[s.style][1]
    for (let i = 0; i < 3; i++)
      sum[i] += (a * parseInt(hex.slice(i * 2, i * 2 + 2), 16)) / 255
  }
  return sum.map((v) => min(0.75, v)) as [number, number, number]
}
export function fireworks(
  c: CanvasRenderingContext2D,
  seconds: number,
  left = -Infinity,
  right = Infinity,
) {
  if (seconds < 0 || seconds >= duration) return
  c.save()
  c.globalCompositeOperation = 'lighter'
  for (const s of shells) {
    const age = seconds - s.at
    if (age < -1.35) break
    // The glow reaches 1.83 radii. Sparks and rising trails stay inside it.
    const reach = s.radius * 2 + 40
    if (s.x + reach < left || s.x - reach > right) continue
    if (age >= -1.35 && age < 2.95) shell(c, s, age)
  }
  c.restore()
}
