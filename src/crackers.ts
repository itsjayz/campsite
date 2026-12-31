import { projected } from './elevation.ts'
import { distance, visible, pines, campSolids } from './trail.ts'
import { glows, styles, type Gleam } from './fireworks.ts'
import type { Point } from './world.ts'

export const box = [
  'Sparkler',
  'Fountain',
  'Ground spinner',
  'Rocket',
  'String crackers',
  'Sky shots',
] as const
const [SPARKLER, FOUNTAIN, SPINNER, ROCKET, STRING, SHOTS] = [0, 1, 2, 3, 4, 5]
// Seconds from touching the flame to the first spark, then the show itself.
export const fuse = [0.5, 1.5, 1.4, 1.5, 1.6, 1.6]
export const show = [15, 7.5, 6, 6.1, 5, 10.1]
// Rockets and sky shots rise in silence. The burst is far off, so its sound
// follows the light.
export const lag = 0.5
// Slow enough to follow all the way up and wait for the burst.
export const climb = 2.1
export const links = 28
export const linkAt = (i: number) => 0.13 * i + 0.05 * Math.sin(i * 2.7)
export const shots = 7
export const shotAt = (i: number) => i * 0.85
export const shotRise = 1

export type Cracker = {
  kind: number
  x: number
  y: number
  // Projected ground contact and the height at which sky pieces burst.
  ground: Point
  ceiling: number
  at: number
  seed: number
}
export type Bang = {
  sound: 'light' | 'fizz' | 'whirr' | 'crack' | 'boom'
  level: number
  x: number
}
type Lamp = { x: number; y: number; r: number; color: string; a: number }

export class Crackers {
  live: Cracker[] = []
  planted: Point | null = null
  placeRocket(p: Point, heading: Point, site?: Point) {
    if (this.planted) return
    for (const face of [heading.x < 0 ? -1 : 1, heading.x < 0 ? 1 : -1]) {
      const q = { x: p.x + face * 34, y: p.y }
      if (
        visible(p, q, site ? campSolids(site) : []) &&
        !pines.some(([x, y]) => distance(q, { x, y }) < 48) &&
        (!site ||
          (distance(q, site) > 52 &&
            distance(q, { x: site.x - 80, y: site.y - 55 }) > 97 &&
            distance(q, { x: site.x + 64, y: site.y - 45 }) > 46))
      )
        return q
    }
  }
  canReach(p: Point) {
    return (
      !!this.planted &&
      distance(p, this.planted) < 51 &&
      visible(p, this.planted)
    )
  }
  last = -1
  private serial = 0
  private previous = 0
  private nextFizz = 0

  // Set it down an arm's length ahead, or closer when the ground runs out.
  spot(p: Point, heading: Point, site?: Point) {
    const len = Math.hypot(heading.x, heading.y) || 1
    const a = Math.atan2(heading.y / len, heading.x / len)
    const clear = (q: Point) =>
      visible(p, q) &&
      (!site ||
        (distance(q, { x: site.x - 71, y: site.y - 45 }) > 82 &&
          distance(q, site) > 44))
    for (const d of [58, 42, 28])
      for (const turn of [0, 0.6, -0.6, 1.2, -1.2]) {
        const q = {
          x: p.x + Math.cos(a + turn) * d,
          y: p.y + Math.sin(a + turn) * d * 0.62,
        }
        if (clear(q)) return q
      }
  }
  light(
    kind: number,
    time: number,
    p: Point,
    heading: Point,
    ceiling: number,
    site?: Point,
  ) {
    if (this.live.length >= 6) return 'Let these burn out first.'
    if (kind === SPARKLER) {
      if (this.live.some((k) => k.kind === SPARKLER))
        return 'One sparkler at a time.'
    }
    const at =
      kind === SPARKLER
        ? p
        : kind === ROCKET && this.planted
          ? this.planted
          : this.spot(p, heading, site)
    if (kind === ROCKET && this.planted) {
      if (!this.canReach(p)) return 'Walk back to the rocket.'
      this.planted = null
    }
    if (!at) return 'Too close to the tent. Find open ground.'
    const ground = projected(at)
    this.last = kind
    this.live.push({
      kind,
      x: at.x,
      y: at.y,
      ground,
      ceiling: Math.min(ground.y - 120, ceiling),
      at: time,
      seed: 4000 + 379 * this.serial++,
    })
    return ''
  }
  // Seconds into the show. Negative while the fuse burns.
  age(k: Cracker, time: number) {
    return time - k.at - fuse[k.kind]
  }
  burst(
    k: Cracker,
    i = 0,
  ): Point & { radius: number; style: number; seed: number } {
    const s = Math.sin(k.seed * 1.3 + i * 4.1)
    const rocket = k.kind === ROCKET
    return {
      x: k.ground.x + (rocket ? 26 * s : (i - 3) * 46 + 12 * s),
      y: k.ceiling + (rocket ? 0 : 30 + 26 * Math.sin(i * 2.4)),
      radius: rocket ? 112 : 64 + 9 * s,
      style: (k.seed + i) % styles,
      seed: k.seed + i * 17,
    }
  }
  update(time: number) {
    const from = this.previous
    this.previous = time
    const sounds: Bang[] = []
    const add = (
      sound: Bang['sound'],
      level: number,
      x: number,
    ) => sounds.push({ sound, level, x })
    const tick = time >= this.nextFizz
    if (tick) this.nextFizz = time + 0.07
    for (const k of this.live) {
      const start = k.at + fuse[k.kind]
      const crossed = (t: number) => start + t > from && start + t <= time
      const t = time - start
      const x = k.ground.x
      const flies = k.kind === ROCKET || k.kind === SHOTS
      if (!flies && k.at > from && k.at <= time) add('light', 0.5, x)
      if (!flies && tick && t < 0) add('fizz', 0.12, x)
      if (tick && t >= 0 && t < show[k.kind]) {
        if (k.kind === SPARKLER) add('fizz', 0.22, x)
        if (k.kind === FOUNTAIN) add('fizz', 0.62 * this.strength(k, time), x)
        if (k.kind === SPINNER) add('whirr', this.strength(k, time), x)
      }
      if (k.kind === ROCKET) {
        if (crossed(climb + lag)) add('boom', 1, x)
      }
      if (k.kind === STRING)
        for (let i = 0; i < links; i++)
          if (crossed(linkAt(i))) add('crack', 0.6 + 0.4 * Math.sin(i * 5), x)
      if (k.kind === SHOTS)
        for (let i = 0; i < shots; i++) {
          if (crossed(shotAt(i) + shotRise + lag)) add('boom', 0.6, x)
        }
    }
    this.live = this.live.filter((k) => this.age(k, time) < show[k.kind])
    return sounds
  }
  strength(k: Cracker, time: number) {
    const t = this.age(k, time),
      end = show[k.kind]
    return Math.max(0, Math.min(1, t * 2.4, (end - t) / 1.3))
  }
  // Where each piece throws light, and how strongly the open sky flashes.
  lights(time: number, hand: Point) {
    const lamps: Lamp[] = []
    const flash: [number, number, number] = [0, 0, 0]
    const sky = (style: number, a: number) => {
      const c = glows[style]
      for (let i = 0; i < 3; i++)
        flash[i] += (a * parseInt(c.slice(i * 2, i * 2 + 2), 16)) / 255
    }
    for (const k of this.live) {
      const t = this.age(k, time),
        { x, y } = k.ground
      const s = this.strength(k, time)
      const flicker = 0.86 + 0.14 * Math.sin(time * 41 + k.seed)
      if (t < 0) {
        const at = k.kind === SPARKLER ? hand : { x: x + 5, y: y - 6 }
        lamps.push({ ...at, r: 34, color: 'ffb060', a: 0.6 * flicker })
        continue
      }
      if (k.kind === SPARKLER)
        lamps.push({ ...hand, r: 125, color: 'ffdc9e', a: 0.85 * s * flicker })
      if (k.kind === FOUNTAIN) {
        lamps.push({ x, y: y - 8, r: 235, color: 'ffbe6a', a: s * flicker })
        lamps.push({ x, y: y - 90, r: 130, color: 'ffe6b0', a: 0.5 * s })
      }
      if (k.kind === SPINNER) {
        const c = spinnerAt(k, t)
        const color = ['ffd06e', 'ff9a86', 'a6f0c4'][Math.floor(t / 2) % 3]
        lamps.push({ ...c, r: 165, color, a: 0.95 * s * flicker })
      }
      if (k.kind === ROCKET) {
        const b = this.burst(k)
        if (t < climb) {
          const u = rise(t / climb)
          lamps.push({
            x: x + (b.x - x) * u,
            y: y + (b.y - y) * u,
            r: 80,
            color: 'ffc27a',
            a: 0.8,
          })
        } else {
          const a = Math.exp(-(t - climb) * 1.9)
          lamps.push({
            x: b.x,
            y: b.y,
            r: 390,
            color: glows[b.style],
            a: 0.8 * a,
          })
          sky(b.style, 0.85 * a)
        }
      }
      if (k.kind === STRING)
        for (let i = 0; i < links; i++) {
          const d = t - linkAt(i)
          if (d < 0 || d > 0.16) continue
          const q = linkSpot(k, i)
          lamps.push({ ...q, r: 150, color: 'ffe0a8', a: 1 - d / 0.16 })
        }
      if (k.kind === SHOTS)
        for (let i = 0; i < shots; i++) {
          const d = t - shotAt(i)
          if (d >= 0 && d < 0.2)
            lamps.push({ x, y: y - 14, r: 110, color: 'ffc88a', a: 1 - d * 5 })
          const e = d - shotRise
          if (e >= 0 && e < 2)
            sky(this.burst(k, i).style, 0.42 * Math.exp(-e * 2.2))
        }
    }
    return { lamps, flash }
  }
  // Open bursts, as the lake sees them.
  gleams(time: number) {
    const list: Gleam[] = []
    for (const k of this.live) {
      if (k.kind !== ROCKET && k.kind !== SHOTS) continue
      const t = this.age(k, time)
      for (let i = 0; i < (k.kind === ROCKET ? 1 : shots); i++) {
        const age = t - (k.kind === ROCKET ? climb : shotAt(i) + shotRise)
        if (age < 0 || age > 3) continue
        const { x, radius, style } = this.burst(k, i)
        list.push({ x, radius, style, a: Math.exp(-age * 1.35) })
      }
    }
    return list
  }
}
export const rise = (u: number) => 1 - (1 - u) ** 1.7
export const spinnerAt = (k: Cracker, t: number) => ({
  x: k.ground.x + 11 * Math.sin(t * 2.3 + k.seed),
  y: k.ground.y + 5 * Math.cos(t * 3.1 + k.seed),
})
// The string lies in a loose curl and burns from one end to the other.
export const linkSpot = (k: Cracker, i: number) => ({
  x: k.ground.x - 30 + i * 2.25,
  y: k.ground.y + 4 * Math.sin(i * 0.42),
})
