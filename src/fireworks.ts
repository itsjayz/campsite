import { random } from './pixels.ts'
import { duration } from './clock.ts'
import { Sparks, type Ray } from './sparks.ts'

type Look = {
  // Colour after the white-hot opening, then the colour it turns at the rim.
  core: Ray
  rim: Ray
  heart: Ray
  glow: string
  // Long gold trails that hang and droop.
  willow?: boolean
  // Stars that split again near the end of their flight.
  split?: boolean
}
const looks: Look[] = [
  {
    core: [255, 196, 92],
    rim: [255, 132, 48],
    heart: [255, 232, 170],
    glow: 'ffa64a',
    willow: true,
  },
  {
    core: [255, 84, 176],
    rim: [255, 38, 72],
    heart: [255, 128, 224],
    glow: 'ff4a92',
  },
  {
    core: [96, 226, 255],
    rim: [44, 122, 255],
    heart: [255, 255, 235],
    glow: '46b4ff',
    split: true,
  },
  {
    core: [186, 112, 255],
    rim: [92, 72, 255],
    heart: [255, 150, 240],
    glow: '9a62ff',
  },
  {
    core: [255, 150, 62],
    rim: [255, 74, 44],
    heart: [120, 255, 196],
    glow: 'ff8040',
    split: true,
  },
  {
    core: [236, 255, 246],
    rim: [84, 255, 188],
    heart: [255, 120, 190],
    glow: '6cf0c0',
  },
]
export const styles = looks.length
export const glows = looks.map((l) => l.glow)
const [GOLD, PINK, BLUE, VIOLET, EMBER, MINT] = [0, 1, 2, 3, 4, 5]

// Seconds from opening until the last glitter goes out, and seconds a shell
// climbs before it opens.
export const burn = 3.9
export const lift = 1.35
type Shot = {
  at: number
  x: number
  y: number
  radius: number
  style: number
  seed: number
  // When the sound of the burst arrives.
  delay: number
  // A fan of sparks thrown up from behind the ridge, without a climb.
  fan?: boolean
}
// Absolute times allow a late arrival to see a shell partway through its flight.
function score() {
  const r = random(3141)
  const shots: Shot[] = []
  function add(
    at: number,
    x: number,
    y: number,
    radius: number,
    style: number,
    fan = false,
  ) {
    shots.push({
      at,
      x,
      y,
      radius,
      style,
      seed: Math.floor(r(100000)),
      delay: 1.05 + r(0.73),
      ...(fan && { fan }),
    })
  }
  const row = (at: number, style: number, sweep: number) => {
    for (let i = 0; i < 19; i++)
      add(
        at + (sweep < 0 ? 18 - i : i) * Math.abs(sweep),
        -640 + i * 128 + r(30),
        -128 - r(12),
        44 + r(14),
        style,
        true,
      )
  }
  // Four parallax-adjusted sight lines, wide enough apart for their bursts to
  // overlap. Each movement has its own pace and pair of colours.
  const lanes = [-170, 310, 708, 1140]
  const pairs = [
    [PINK, GOLD],
    [VIOLET, BLUE],
    [EMBER, MINT],
    [BLUE, PINK],
    [GOLD, VIOLET],
  ]
  for (let movement = 0; movement < 5; movement++) {
    const gap = [5, 4.4, 5.4, 4, 3.4][movement]
    const [a, b] = pairs[movement]
    for (let beat = 0; beat * gap < (movement === 4 ? 39 : 57); beat++) {
      const time = movement * 60 + beat * gap
      if (time < 4) continue
      const pattern = (beat + movement) % 5
      // Once a minute the sky clears for one enormous gold willow.
      if (pattern === 4 && beat % 2) {
        add(time, 120 + r(60), -224, 112, GOLD)
        add(time + 0.5, 860 + r(60), -228, 112, GOLD)
        continue
      }
      if (pattern === 1) row(time - 0.3, beat % 2 ? a : b, beat % 2 ? 0.05 : -0.05)
      lanes.forEach((lane, i) => {
        const x = lane + r(170) - 85
        const at = time + (pattern === 2 ? i * 0.42 : r(0.4))
        const tone = (i + beat) % 2 ? a : b
        add(at, x, -222 - r(26), 82 + r(26), tone)
        // A neighbour opens through the first while it is still bright.
        add(
          at + 0.45 + r(0.5),
          x + (i % 2 ? 1 : -1) * (84 + r(50)),
          -190 - r(40),
          56 + r(24),
          pattern === 3 ? GOLD : tone === a ? b : a,
        )
        add(
          at + 1.3 + r(0.6),
          x + r(260) - 130,
          -216 - r(50),
          48 + r(26),
          (beat + i) % styles,
        )
        if (movement > 2)
          add(at + 2.2 + r(0.5), x + r(300) - 150, -204 - r(50), 52 + r(30), tone)
      })
    }
  }
  // The last twenty seconds build without a gap into a wall of gold.
  for (let i = 0; i < 41; i++) {
    const x = -440 + ((i * 7) % 41) * 49
    add(279 + i * 0.17, x, -196 - r(52), 76 + r(30), 1 + (i % 5))
  }
  row(280, PINK, 0.06)
  row(283, BLUE, -0.06)
  for (let i = 0; i < 52; i++)
    add(
      286 + i * 0.17,
      -480 + ((i * 11) % 52) * 40,
      -200 - r(54),
      78 + r(32),
      i % 5 === 3 ? PINK : GOLD,
    )
  row(289, GOLD, 0.05)
  row(292, GOLD, -0.05)
  for (let i = 0; i < 16; i++)
    add(295 + i * 0.07, -420 + ((i * 7) % 16) * 132, -226 - r(16), 104 + r(12), GOLD)

  // Midnight opens over every clearing at once.
  add(0, 302, -230, 104, GOLD)
  add(0.2, 860, -226, 96, PINK)
  add(0.22, -452, -232, 92, VIOLET)
  add(0.5, 90, -204, 78, PINK)
  add(0.61, 1574, -229, 92, BLUE)
  add(0.8, 560, -236, 74, VIOLET)
  add(1.05, 1090, -206, 80, BLUE)
  add(1.3, -120, -224, 84, BLUE)
  add(1.42, -590, -184, 56, GOLD)
  add(1.6, 400, -188, 58, MINT)
  add(1.9, 1690, -178, 58, EMBER)
  add(2.1, 740, -210, 86, GOLD)
  add(2.5, 180, -238, 62, EMBER)
  add(2.8, 980, -240, 66, MINT)
  row(0.3, PINK, 0.03)
  row(3, GOLD, -0.04)
  return shots.sort((a, b) => a.at - b.at)
}
export const shells = score()
type Shell = Pick<Shot, 'x' | 'y' | 'radius' | 'style' | 'seed' | 'fan'>
const { min, max, sin, cos, exp, ceil, sqrt, floor } = Math
const smooth = (a: number, b: number, t: number) => {
  const u = min(1, max(0, (t - a) / (b - a)))
  return u * u * (3 - 2 * u)
}
const white: Ray = [255, 246, 226]
const mix = (a: Ray, b: Ray, u: number): Ray => [
  a[0] + (b[0] - a[0]) * u,
  a[1] + (b[1] - a[1]) * u,
  a[2] + (b[2] - a[2]) * u,
]

// Soft light is one small painted disc per colour, stretched to size.
const discs = new Map<string, HTMLCanvasElement>()
export function halo(
  c: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  color: string,
  alpha: number,
  squash = 1,
) {
  if (alpha <= 0.004) return
  let disc = discs.get(color)
  if (!disc) {
    disc = document.createElement('canvas')
    disc.width = disc.height = 96
    const d = disc.getContext('2d')!
    const g = d.createRadialGradient(48, 48, 0, 48, 48, 48)
    g.addColorStop(0, '#' + color)
    g.addColorStop(0.18, '#' + color + 'a8')
    g.addColorStop(0.45, '#' + color + '3c')
    g.addColorStop(0.75, '#' + color + '0e')
    g.addColorStop(1, '#' + color + '00')
    d.fillStyle = g
    d.fillRect(0, 0, 96, 96)
    discs.set(color, disc)
  }
  c.globalAlpha = min(1, alpha)
  c.drawImage(disc, x - r, y - r * squash, 2 * r, 2 * r * squash)
}
// Light in the air around a burst: a white flash, then coloured haze.
function air(c: CanvasRenderingContext2D, s: Shell, t: number) {
  if (t < 0) return
  const { glow } = looks[s.style]
  const fade = min(1, (burn - t) * 0.6)
  if (s.fan) {
    halo(c, s.x, s.y - 14, s.radius * 1.5, glow, 0.42 * exp(-t * 1.9))
    return
  }
  halo(c, s.x, s.y, s.radius * 3.3, glow, (0.5 * exp(-t * 1.3) + 0.1) * fade)
  halo(c, s.x, s.y, s.radius * 1.5, glow, 0.9 * exp(-t * 1.5))
  if (t < 0.9)
    halo(c, s.x, s.y, s.radius * (0.5 + 0.6 * min(1, t * 5)), 'fff4e0', 0.9 * exp(-t * 6))
}
// How much of the full spread a spark has covered.
const spread = (t: number, k: number) => 1 - exp(-t * k)
const steps = 64
const along = new Float32Array(steps),
  sag = new Float32Array(steps),
  dim = new Float32Array(steps)
// Stars of one shell share their timing, so a trail is worked out once and
// only turned and scaled for each star.
function trail(t: number, length: number, R: number, k: number, pull: number) {
  const from = max(0, t - length)
  const a = spread(from, k),
    b = spread(t, k)
  const drop = (u: number) => (pull * u * u) / (1 + 0.16 * u)
  const n = min(steps, max(1, ceil(R * (b - a) + drop(t) - drop(from))))
  for (let i = 0; i < n; i++) {
    const u = n > 1 ? i / (n - 1) : 1
    const f = a + (b - a) * u
    along[i] = f
    sag[i] = drop(min(t, -Math.log(max(1e-6, 1 - f)) / k))
    dim[i] = u * u
  }
  return n
}
function comet(g: Sparks, s: Shell, t: number) {
  const { core } = looks[s.style]
  const spot = (d: number) => ({
    x: s.x - 18 * d + sin(d * 21 + s.seed) * 1.2,
    y: s.y + 62 * d + 51 * d * d,
  })
  const rand = random(s.seed)
  const left = t < 0 ? 1 : 1 - t / 0.35
  for (let j = 0; j < 46; j++) {
    const back = j * 0.0125
    const d = back - t
    if (d < 0) continue
    const p = spot(d),
      u = 1 - j / 46
    // The tail sheds gold dust that drifts down behind it.
    g.add(p.x, p.y, j < 8 ? white : core, u * u * left)
    if (j > 5)
      g.add(p.x + rand(5) - 2.5, p.y + back * 26 + rand(6), looks[GOLD].core, (0.2 + rand(0.5)) * u * left)
  }
  if (t < 0) {
    const p = spot(-t)
    g.dot(p.x, p.y, white, 1)
  }
}
function fan(g: Sparks, s: Shell, t: number) {
  const { core, rim } = looks[s.style]
  if (t > 1.9) return
  const rand = random(s.seed)
  const n = trail(t, 0.2 + t * 0.12, s.radius, 2.3, 24)
  const color = mix(white, mix(core, rim, smooth(0.4, 1.1, t)), smooth(0, 0.24, t))
  for (let i = 0; i < 26; i++) {
    const a = -1.571 + (i / 25 - 0.5) * 1.75 + rand(0.1),
      v = s.radius * (0.7 + rand(0.42)),
      life = 0.9 + rand(0.95)
    if (t > life) continue
    const on = min(1, (life - t) * 2.4)
    const vx = cos(a) * v,
      vy = sin(a) * v
    g.streak(s.x, s.y, vx, vy, n, along, sag, dim, color, on * 0.8)
    g.dot(s.x + vx * along[n - 1], s.y + vy * along[n - 1] + sag[n - 1], mix(color, white, 0.4), on * 0.8)
  }
}
// Share is the part of a full shell's sparks to draw. Where many overlap,
// fewer from each fill the sky just as well.
export function shell(g: Sparks, s: Shell, t: number, share = 1) {
  if (s.fan) {
    if (t >= 0) fan(g, s, t)
    return
  }
  if (t < 0.35) comet(g, s, t)
  if (t < 0 || t >= burn) return
  const { core, rim, heart, willow, split } = looks[s.style]
  const R = s.radius
  const tick = floor(t * 15)
  const k = willow ? 1.75 : 2.5,
    pull = willow ? 9 : 5
  // Stars leave in every direction of a ball, so streaks fill its face.
  let part = 0
  const cast = (
    count: number,
    size: number,
    even: number,
    hot: Ray,
    cool: Ray,
    lives: number,
    n: number,
  ) => {
    const tint = mix(mix(white, hot, smooth(0.02, 0.24, t)), cool, smooth(0.55, 1.25, t))
    const tip = mix(tint, white, t < 0.3 ? 0.6 : 0.3)
    const last = n - 1
    const rand = random(s.seed + 7919 * ++part)
    count = ceil(count * share)
    for (let i = 0; i < count; i++) {
      const z = rand(2) - 1,
        turn = rand(6.283),
        v = R * size * (1 - even + rand(2 * even)),
        life = lives * (0.62 + rand(0.38)),
        phase = rand(100)
      if (t > life) continue
      const flat = sqrt(1 - z * z * 0.96) * v
      const vx = cos(turn) * flat,
        vy = sin(turn) * flat
      const out = min(1, (life - t) * 1.7)
      const flicker = t < 0.9 ? 1 : 0.5 + 0.5 * sin(phase + tick * 2.3)
      const on = out * (0.72 + 0.28 * flicker)
      const crumble = willow && t > 0.7
      const key = crumble ? i * 13 + tick * 5 : -1
      g.streak(s.x, s.y, vx, vy, last, along, sag, dim, tint, on, key)
      const x = s.x + vx * along[last],
        y = s.y + vy * along[last] + sag[last]
      if (i % 4) g.dot(x, y, tip, on * 0.9)
      else {
        g.dot(x, y, tip, on)
        g.add(x - 1, y, tint, on * 0.6)
        g.add(x + 2, y + 1, tint, on * 0.6)
        g.add(x, y - 1, tint, on * 0.6)
        g.add(x + 1, y + 2, tint, on * 0.6)
      }
    }
  }
  const life = willow ? burn : 2.9
  let n = trail(t, willow ? 0.4 + t * 0.7 : 0.34 + t * 0.16, R, k, pull)
  cast(ceil(R * (willow ? 2.3 : 3.1)), 1, 0.13, core, rim, life, n)
  // A second colour burns inside the ball.
  if (!willow && t < 2.2) {
    n = trail(t, 0.3, R * 0.55, k, pull)
    cast(ceil(R * 1.7), 0.56, 0.16, heart, core, 2.2, n)
  }
  // Fine dust hangs where the stars have been, twinkling as it falls.
  if (t > 0.5) {
    const seen = smooth(0.5, 1.1, t) * min(1, (burn - t) * 0.7)
    const rand = random(s.seed + 51)
    const count = ceil(R * (willow ? 3.4 : 4.6) * share)
    const dust = mix(rim, white, 0.35),
      pale = mix(core, white, 0.75)
    const reach = R * spread(t, k)
    const drift = 7 * (t - 0.5) + 3.4 * (t - 0.5) ** 2
    for (let i = 0; i < count; i++) {
      const turn = rand(6.283),
        far = sqrt(rand()) * 1.08 * reach,
        fall = 0.55 + rand(0.9),
        beat = floor(rand(64))
      // Each grain flares for a moment, then waits its turn again.
      const glint = (beat + tick * (3 + (i % 3))) & 7
      if (glint > 2) continue
      const x = s.x + cos(turn) * far + 3 * sin(t + beat),
        y = s.y + sin(turn) * far + drift * fall
      if (glint === 0 && i % 4 === 0) g.dot(x, y, pale, seen)
      else g.add(x, y, i % 2 ? dust : pale, seen * 0.9)
    }
  }
  // Late stars break open again: small bright flowers inside the old one.
  if (split && t > 1.05 && t < 2.6) {
    const rand = random(s.seed + 97)
    for (let i = 0; i < 9; i++) {
      const start = 1.05 + rand(0.75),
        turn = rand(6.283),
        far = R * (0.45 + rand(0.55))
      const u = t - start
      if (u < 0 || u > 0.75) continue
      const x = s.x + cos(turn) * far,
        y = s.y + sin(turn) * far + 6
      const on = min(1, (0.75 - u) * 2.6)
      const size = R * 0.24 * spread(u, 5.5)
      for (let j = 0; j < 14; j++) {
        const a = (j * 6.283) / 14 + i
        for (let q = 0.45; q <= 1; q += 0.11)
          g.add(x + cos(a) * size * q, y + sin(a) * size * q + 5 * u * u, u < 0.2 ? white : heart, on * q)
      }
      if (u < 0.18) g.dot(x, y, white, 2)
    }
  }
}
// One burst on its own, for the pieces lit at camp.
const near = new Sparks()
export function burst(c: CanvasRenderingContext2D, s: Shell, t: number) {
  if (t < 0 || t >= burn) return
  c.save()
  c.globalCompositeOperation = 'lighter'
  air(c, s, t)
  c.globalAlpha = 1
  const reach = ceil(s.radius * 1.3 + 12)
  near.open(s.x - reach, s.y - reach, 2 * reach, 2 * reach + 60)
  shell(near, s, t)
  near.close(c)
  c.restore()
}
const rgb = glows.map((g) =>
  [0, 2, 4].map((i) => parseInt(g.slice(i, i + 2), 16) / 255),
)
export type Gleam = { x: number; style: number; radius: number; a: number }
// Bursts bright enough to show on the lake.
export function gleams(seconds: number, last = Infinity) {
  const list: Gleam[] = []
  if (seconds < 0 || seconds >= duration) return list
  for (const s of shells) {
    const age = seconds - s.at
    if (age < 0) break
    if (age > 3 || s.at > last + lift) continue
    const a = exp(-age * 1.35) * min(1, age * 10) * (s.fan ? 0.3 : 1)
    list.push({ x: s.x, style: s.style, radius: s.radius, a })
  }
  return list
}
// Light from the open sky on the ground: colour and strength of recent bursts.
export function skyFlash(seconds: number, last = Infinity): [number, number, number] {
  const sum: [number, number, number] = [0, 0, 0]
  for (const g of gleams(seconds, last)) {
    const c = rgb[g.style]
    for (let i = 0; i < 3; i++) sum[i] += c[i] * g.a * (g.radius / 90) * 0.42
  }
  // Many bursts together lean toward full daylight without ever strobing.
  return sum.map((v) => 1.1 * (1 - exp(-v / 1.1))) as [number, number, number]
}
const far = new Sparks()
// Total radius of open shells drawn in full before they share their sparks.
let plenty = 2600
export const thrifty = () => {
  plenty = 850
}
export function fireworks(
  c: CanvasRenderingContext2D,
  seconds: number,
  left = -Infinity,
  right = Infinity,
  last = Infinity,
) {
  if (seconds < 0 || seconds >= duration) return
  const seen: { s: Shot; age: number }[] = []
  for (const s of shells) {
    const age = seconds - s.at
    if (age < -lift || s.at > last + lift) break
    const reach = s.radius * 3.3
    if (age < burn && s.x + reach > left && s.x - reach < right)
      seen.push({ s, age })
  }
  if (!seen.length) return
  c.save()
  c.globalCompositeOperation = 'lighter'
  for (const { s, age } of seen) air(c, s, age)
  c.globalAlpha = 1
  const { e, f } = c.getTransform()
  far.open(-e, -f, c.canvas.width, c.canvas.height)
  let open = 0
  for (const { s, age } of seen) if (age > 0 && !s.fan) open += s.radius
  const share = min(1, max(0.3, plenty / max(1, open)))
  for (const { s, age } of seen)
    if (s.x + s.radius * 1.3 > left && s.x - s.radius * 1.3 < right)
      shell(far, s, age, share)
  far.close(c)
  c.restore()
}
