import { grade } from './elevation.ts'
import {
  distance,
  edgeDistance,
  move,
  pitchArea,
  campSolids,
  start,
  visible,
} from './trail.ts'
import { groundScale as slope, type Point } from './world.ts'

export type Walker = Point & { heading: Point; stride: number; moving: boolean }
function walker(x: number, y: number): Walker {
  return { x, y, heading: { x: 0, y: -1 }, stride: 0, moving: false }
}
function advance(
  p: Walker,
  x: number,
  y: number,
  step: number,
  radius: number,
  gear: ReturnType<typeof campSolids>,
) {
  const before = { x: p.x, y: p.y },
    length = Math.hypot(x, y)
  if (length > 0)
    step /= 1 + grade(p) * Math.abs(y / length) * (y < 0 ? 0.22 : 0.08)
  if (length > 0)
    move(p, (x * step) / length, ((y * step) / length) * slope, radius, gear)
  const d = distance(before, p)
  p.moving = d > 0.01
  if (p.moving) {
    p.heading = { x: (p.x - before.x) / d, y: (p.y - before.y) / slope / d }
    p.stride += d / (radius === 8 ? 8 : 5)
  }
}

export class Walk {
  player = walker(start.x, start.y)
  dog = walker(start.x - 38, start.y - 23)
  seated = false
  // In the sleeping bag, with the tent zipped shut.
  asleep = false
  // The dog lies down once it reaches the tent door.
  curled = false
  private settling = 0
  // Seconds since the dog noticed the sun. It stretches, then barks once.
  greeting: number | null = null
  // Either way the camper has stopped walking and the camp frame holds still.
  get settled() {
    return this.seated || this.asleep
  }
  sniffing = false
  barking = 0
  fetch: {
    origin: Point
    target: Point
    age: number
    returning: boolean
  } | null = null
  toss() {
    if (this.fetch || this.asleep || this.greeting !== null) return false
    const p = this.player
    const angle = Math.atan2(p.heading.y, p.heading.x)
    for (const range of [154, 105, 72])
      for (const offset of [0, 0.65, -0.65, 1.4, -1.4, 2.3, -2.3, Math.PI]) {
        const target = {
          x: p.x + range * Math.cos(angle + offset),
          y: p.y + range * slope * Math.sin(angle + offset),
        }
        if (
          edgeDistance(target) < 36 ||
          distance(this.dog, target) < 50 ||
          !visible(p, target, this.gear) ||
          !visible(this.dog, target, this.gear)
        )
          continue
        p.heading = { x: Math.cos(angle + offset), y: Math.sin(angle + offset) }
        this.fetch = {
          origin: { x: p.x, y: p.y },
          target,
          age: 0,
          returning: false,
        }
        this.sniffing = false
        this.rest = 0
        this.tracks = [this.fetch.origin]
        this.barking = 0.2
        return true
      }
    return false
  }
  get ball() {
    const f = this.fetch
    if (!f || f.returning) return
    const u = Math.min(1, Math.max(0, (f.age - 0.12) / 0.65))
    return {
      x: f.origin.x + (f.target.x - f.origin.x) * u,
      y: f.origin.y + (f.target.y - f.origin.y) * u,
      height:
        4 +
        (1 - u) * (24 + 10 * Math.min(1, f.age / 0.12)) +
        Math.sin(u * Math.PI) * 34 +
        Math.max(0, 1 - (f.age - 0.77) * 2.6) *
          Math.abs(Math.sin(Math.max(0, f.age - 0.77) * 16)) *
          8,
    }
  }
  private rest = 0
  private nextSniff = 4
  private cooldown = 0
  private warned = false
  private tracks: Point[] = []
  private elapsed = 0
  site?: Point
  private gear: ReturnType<typeof campSolids> = []
  get available() {
    if (this.site) return
    return pitchArea({
      x: Math.round(this.player.x),
      y: Math.round(this.player.y),
    })
  }
  interact(chosen?: Point) {
    if (chosen) {
      this.site = chosen
      this.tracks = []
      return
    }
    if (!this.available) return this.sit()
    const site = { x: Math.round(this.player.x), y: Math.round(this.player.y) }
    this.site = site
    this.gear = campSolids(site)
    this.resetPosition()
  }
  syncGear(stage: number, wood: boolean) {
    if (!this.site) return
    const parts = campSolids(this.site)
    this.gear = parts.filter(
      (_, i) =>
        i === 6 ||
        (i === 1 && stage >= 2) ||
        (stage === 4 && (i !== 5 || wood)),
    )
    for (const actor of [this.player, this.dog])
      move(actor, 0, 0, actor === this.player ? 8 : 5, this.gear)
  }
  private resetPosition() {
    if (!this.site) return
    const { x, y } = this.site
    Object.assign(this.player, { x: x - 64, y: y + 36 })
    Object.assign(this.dog, { x: x + 63, y: y + 26 })
    this.tracks = []
  }
  get nearChair() {
    return (
      !!this.site &&
      distance(this.player, { x: this.site.x - 66, y: this.site.y + 14 }) < 67
    )
  }
  // Standing before the open tent door.
  get nearTent() {
    return (
      !!this.site &&
      distance(this.player, { x: this.site.x - 45, y: this.site.y - 38 }) < 62
    )
  }
  sleep() {
    if (!this.site || this.settled) return false
    this.fetch = null
    this.asleep = true
    this.curled = false
    this.settling = 0
    this.sniffing = false
    this.tracks = []
    this.player.moving = false
    return true
  }
  wake() {
    if (!this.asleep || !this.site) return false
    this.asleep = this.curled = false
    const { x, y } = this.site
    Object.assign(this.player, { x: x - 52, y: y - 30, moving: false })
    this.player.heading = { x: 0.3, y: 1 }
    this.tracks = []
    this.nextSniff = this.elapsed + 4
    move(this.player, 0, 0, 8, this.gear)
    return true
  }
  // The dog follows to the tent, turns once and guards the door.
  guardTent(dt: number) {
    if (!this.asleep || !this.site || this.curled) return
    const dog = this.dog
    const spot = { x: this.site.x - 20, y: this.site.y - 45 }
    const gap = distance(dog, spot)
    this.settling += dt
    if (gap > 4 && this.settling < 5) {
      advance(
        dog,
        spot.x - dog.x,
        (spot.y - dog.y) / slope,
        Math.min(gap, dt * 118),
        5,
        this.gear,
      )
      return
    }
    dog.moving = false
    dog.heading = { x: -1, y: 0 }
    this.curled = true
  }
  greetSun(side: number) {
    if (this.fetch || this.greeting !== null) return false
    this.greeting = 0
    this.dog.moving = false
    this.dog.heading = { x: side < 0 ? -1 : 1, y: 0 }
    this.sniffing = false
    return true
  }
  // Runs whether the camper walks, sits or sleeps.
  greet(dt: number, bark: () => void) {
    if (this.greeting === null) return
    const before = this.greeting
    this.greeting += dt
    this.dog.moving = false
    if (before < 2.3 && this.greeting >= 2.3) {
      this.barking = 0.48
      bark()
    }
    if (this.settled) this.barking = Math.max(0, this.barking - dt)
    if (this.greeting >= 3.4) this.greeting = null
  }
  // How deep the dog is in its morning stretch, 0 to 1.
  get stretch() {
    const t = this.greeting ?? 9
    return Math.max(0, Math.min(1, t * 2.4, (2 - t) * 2.6))
  }
  sit() {
    if (!this.nearChair) return
    this.resetPosition()
    this.fetch = null
    this.seated = true
    this.tracks = []
  }
  stand() {
    if (!this.seated) return
    this.seated = false
    this.resetPosition()
  }
  watchCamp(dt: number, site: Point) {
    if (this.greeting !== null) return
    this.fetch = null
    const dog = this.dog
    this.sniffing = false
    this.tracks = []
    const spot = { x: site.x + 72, y: site.y + 26 }
    const alongFront = { x: site.x + 24, y: site.y + 48 }
    const target = visible(dog, spot, this.gear)
      ? spot
      : visible(dog, alongFront, this.gear)
        ? alongFront
        : { x: dog.x, y: site.y + 50 }
    const gap = distance(dog, target)
    if (gap > 3)
      advance(
        dog,
        target.x - dog.x,
        (target.y - dog.y) / slope,
        Math.min(gap, dt * 138),
        5,
        this.gear,
      )
    else {
      dog.moving = false
      dog.heading = { x: -1, y: 0 }
    }
  }
  update(dt: number, x: number, y: number, bark: () => void) {
    if (this.seated && (x || y)) this.stand()
    if (this.settled) return
    this.elapsed += dt
    this.cooldown -= dt
    this.barking = Math.max(0, this.barking - dt)
    const p = this.player,
      d = this.dog
    advance(p, x, y, dt * 108, 8, this.gear)
    // Keep footprints through narrow turns so a short-cut never crosses a solid.
    const last = this.tracks.at(-1)
    if (!last || distance(last, p) > 9) this.tracks.push({ x: p.x, y: p.y })
    const gap = distance(p, d)
    if (this.greeting !== null) return
    const f = this.fetch
    if (f) {
      f.age += dt
      if (f.age > 9) this.fetch = null
      else if (!f.returning) {
        const remaining = distance(d, f.target)
        if (f.age < 0.2) d.moving = false
        else if (remaining > 8)
          advance(
            d,
            f.target.x - d.x,
            (f.target.y - d.y) / slope,
            Math.min(remaining, dt * 205),
            5,
            this.gear,
          )
        else {
          d.moving = false
          this.sniffing = true
          if (f.age >= 0.88) {
            f.returning = true
            this.sniffing = false
          }
        }
        return
      } else if (gap < 32 && visible(d, p, this.gear)) {
        this.fetch = null
        this.barking = 0.35
        this.nextSniff = this.elapsed + 4
        d.moving = false
        bark()
        return
      }
    }
    const edge = Math.min(edgeDistance(d), edgeDistance(p))
    if (edge > 68) this.warned = false
    if (edge < 26 && !this.warned && this.cooldown <= 0) {
      this.warned = true
      this.cooldown = 6
      this.barking = 0.48
      this.rest = 0
      bark()
    }
    if (
      !this.fetch &&
      this.elapsed > this.nextSniff &&
      gap < 100 &&
      edge > 70
    ) {
      this.rest = 0.85
      this.nextSniff = this.elapsed + 5.2 + 1.6 * Math.sin(this.elapsed)
    }
    this.rest -= dt
    this.sniffing = this.rest > 0 && gap < 145
    if (this.sniffing || this.barking > 0) {
      d.moving = false
      return
    }
    const { x: fx, y: fy } = p.heading
    const lead = p.moving ? 68 : 0
    let target: Point = {
      x: p.x + fx * lead + fy * 38,
      y: p.y + (fy * lead - fx * 38) * slope,
    }
    if (
      this.fetch ||
      edgeDistance(target) < 30 ||
      !visible(p, target, this.gear)
    )
      target = p
    if (visible(d, p, this.gear)) {
      this.tracks = []
      if (!visible(d, target, this.gear)) target = p
    } else {
      let i = this.tracks.length - 1
      while (i > 0 && !visible(d, this.tracks[i], this.gear)) i--
      if (i > 0) this.tracks.splice(0, i)
      if (this.tracks.length > 1 && distance(d, this.tracks[0]) < 8)
        this.tracks.shift()
      target = this.tracks[0] ?? p
    }
    const remaining = distance(target, d)
    const stop = target === p ? 29 : 5
    if (remaining <= stop) {
      d.moving = false
      return
    }
    advance(
      d,
      target.x - d.x,
      (target.y - d.y) / slope,
      Math.min(remaining, dt * (gap > 115 ? 208 : 145)),
      5,
      this.gear,
    )
  }
}
