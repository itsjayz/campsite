import { projected } from './elevation.ts'
import { bike, start } from './trail.ts'
import type { Point } from './world.ts'

// The opening ride, in seconds after "Enter camp". The bike rolls in level
// along the road at a steady speed, brakes, dips on its fork and settles.
// The rider puts a foot down, the dog hops off, the rider swings a leg over,
// shoulders the pack and walks to the trailhead.
export const beats = {
  arrive: 4.4,
  cut: 4.75,
  stand: 4.95,
  hop: 5.3,
  land: 5.95,
  dismount: 6.65,
  shoulder: 5.68,
  shouldered: 6.78,
  end: 8.65,
}
// The road in plan coordinates, from beyond the trees to the pull-off. It
// runs almost level across the frame, matching the side view of the bike.
export const ramp = [
  [1230, 1766],
  [1000, 1763],
  [800, 1756],
  [640, 1748],
  [bike.x, bike.y],
]
const lengths = ramp
  .slice(1)
  .map((p, i) => Math.hypot(p[0] - ramp[i][0], p[1] - ramp[i][1]))
const total = lengths.reduce((a, b) => a + b, 0)
const clamp = (v: number) => Math.max(0, Math.min(1, v))
const smooth = (v: number) => {
  const t = clamp(v)
  return t * t * (3 - 2 * t)
}
export function along(u: number): Point {
  let d = total * clamp(u)
  for (let i = 0; i < lengths.length; i++) {
    if (d <= lengths[i] || i === lengths.length - 1) {
      const f = Math.min(1, d / lengths[i])
      return {
        x: ramp[i][0] + (ramp[i + 1][0] - ramp[i][0]) * f,
        y: ramp[i][1] + (ramp[i + 1][1] - ramp[i][1]) * f,
      }
    }
    d -= lengths[i]
  }
  return { x: bike.x, y: bike.y }
}
export const roadLength = total
// Steady cruise until the brakes go on, then uniform deceleration to rest.
export const brakeAt = 2.3
const cruise = total / (brakeAt + (beats.arrive - brakeAt) / 2)
export const wheelRadius = 15
export const dismountAt = { x: bike.x - 5, y: bike.y + 14 }
export const dogLanding = { x: bike.x + 46, y: bike.y + 17 }
export const dogHome = { x: start.x - 38, y: start.y - 23 }

export class Arrival {
  // -1 while the title waits for a gesture.
  t = -1
  done = false
  get waiting() {
    return this.t < 0 && !this.done
  }
  get playing() {
    return this.t >= 0 && !this.done
  }
  begin() {
    if (this.waiting) this.t = 0
  }
  skip() {
    this.t = beats.end
    this.done = true
  }
  update(dt: number) {
    if (!this.playing) return
    this.t += dt
    if (this.t >= beats.end) this.done = true
  }
  get travelled() {
    const t = Math.max(0, Math.min(beats.arrive, this.t))
    if (t <= brakeAt) return cruise * t
    const b = t - brakeAt
    return cruise * (brakeAt + b - (b * b) / (2 * (beats.arrive - brakeAt)))
  }
  get speed() {
    if (this.t < 0 || this.t >= beats.arrive) return 0
    return this.t <= brakeAt
      ? cruise
      : (cruise * (beats.arrive - this.t)) / (beats.arrive - brakeAt)
  }
  get bikeFeet(): Point {
    return projected(along(this.travelled / total))
  }
  // Facing left the wheels turn anticlockwise, one radius per radian.
  get wheel() {
    return -this.travelled / wheelRadius
  }
  // The fork compresses under braking, then rebounds once and settles.
  get dive() {
    if (this.t < brakeAt) return 0
    if (this.t < beats.arrive) return clamp((this.t - brakeAt) / 0.25)
    const s = this.t - beats.arrive
    return Math.exp(-s * 6) * Math.cos(s * 15)
  }
  get footDown() {
    return this.t > beats.arrive - 0.35
  }
  get moving() {
    return this.t >= 0 && this.t < beats.arrive
  }
  get idling() {
    return this.t >= beats.arrive && this.t < beats.cut
  }
  // Resting on the side stand drops the frame a touch.
  get onStand() {
    return smooth((this.t - beats.stand) / 0.18)
  }
  // The rider rises off the seat before swinging a leg over.
  get rise() {
    return smooth((this.t - beats.shoulder + 0.25) / 0.37)
  }
  get swing() {
    return clamp((this.t - beats.shoulder) / (beats.dismount - beats.shoulder))
  }
  get settle() {
    return smooth((this.swing - 0.39) / 0.59)
  }
  get riderOn() {
    return this.t < beats.dismount
  }
  get dogOn() {
    return this.t < beats.hop
  }
  get packed() {
    return this.t >= beats.dismount
  }
  get lamp() {
    return this.t < beats.cut ? 1 : 1 - smooth((this.t - beats.cut) / 0.4)
  }
  // Ground position of the rider once off the bike, walking to the trailhead.
  get rider() {
    const k = smooth(
      (this.t - beats.shouldered) / (beats.end - beats.shouldered),
    )
    // A curving path around the front tyre keeps both boots on the near
    // side until the rider has cleared the handlebars.
    const u = 1 - k
    return {
      x: dismountAt.x * u * u + 2 * u * k * (bike.x - 92) + start.x * k * k,
      y: dismountAt.y * u * u + 2 * u * k * (bike.y + 26) + start.y * k * k,
      walking: k > 0 && k < 1,
    }
  }
  // The dog leaves the rack in a short arc, then trots to the rider's side.
  get dog() {
    const hop = clamp((this.t - beats.hop) / (beats.land - beats.hop))
    const rack = { x: bike.x + 27, y: bike.y + 2 }
    if (hop < 1) {
      const k = smooth(hop)
      return {
        x: rack.x + (dogLanding.x - rack.x) * k,
        y: rack.y + (dogLanding.y - rack.y) * k,
        height: 40 * (1 - hop) + 22 * Math.sin(Math.PI * hop) * (1 - hop * 0.4),
        walking: hop > 0,
      }
    }
    const k = smooth((this.t - beats.land - 0.25) / 2.25)
    return {
      x: dogLanding.x + (dogHome.x - dogLanding.x) * k,
      y:
        dogLanding.y +
        (dogHome.y - dogLanding.y) * smooth((k - 0.66) / 0.34) +
        17 * Math.sin(k * Math.PI),
      height: 0,
      walking: k > 0 && k < 1,
    }
  }
}
