import type { CampState } from './camp.ts'
import type { Walk } from './walk.ts'
import type { Point } from './world.ts'
import { distance } from './trail.ts'

type Gesture =
  | 'pack'
  | 'tent'
  | 'bed'
  | 'table'
  | 'chair'
  | 'pit'
  | 'fuel'
  | 'kettle'
  | 'rocket'
  | 'match'
  | 'pan'
type Job = {
  target: Point
  face: number
  gesture: Gesture
  touch: () => void
  elapsed: number
  touched: boolean
}
const ease = (v: number) => {
  const t = Math.max(0, Math.min(1, v))
  return t * t * (3 - 2 * t)
}

// The actor walks to each ground contact. The actual prop or fire changes
// on the contact frame, independently of how often the canvas redraws.
export class CampActions {
  private state: CampState
  private walk: Walk
  private jobs: Job[] = []
  anchor?: Point
  table = false
  knee = 0
  reach = 0
  material = -1
  struck = false
  private pending: number[] = []
  constructor(state: CampState, walk: Walk) {
    this.state = state
    this.walk = walk
  }
  get busy() {
    return !!this.jobs.length
  }
  get gesture() {
    return this.jobs[0]?.gesture
  }
  private add(
    gesture: Gesture,
    x: number,
    y: number,
    face: number,
    touch: () => void,
  ) {
    const origin = this.anchor!
    this.jobs.push({
      target: { x: origin.x + x, y: origin.y + y },
      face,
      gesture,
      touch,
      elapsed: 0,
      touched: false,
    })
  }
  handlePiece(face: number, lighting: boolean, touch: () => void) {
    this.anchor = { x: this.walk.player.x, y: this.walk.player.y }
    this.add(lighting ? 'match' : 'rocket', 0, 0, face, touch)
  }
  // Walk to the tent, crawl in and zip the door.
  sleep() {
    const w = this.walk,
      s = this.state
    if (this.busy || s.panel || w.asleep) return
    if (!s.dark) return s.say('The sun is up. The bed can wait.')
    if (!w.site || s.setup < 3)
      return s.say('Pitch the tent and unroll the bedding to sleep.')
    if (!s.atCamp(w)) return s.say('Your bed is back at camp.')
    w.stand()
    this.anchor = w.site
    this.add('bed', -30, -38, -1, () => s.sleep(w))
  }
  cook(i: number) {
    const s = this.state
    if (s.panel !== 'cook' || this.busy || !this.walk.site) return
    s.panel = null
    if (!s.canCook(i))
      return s.say(
        'Gather ' + (i ? 'mushrooms' : 'berries') + ' on the hillside.',
      )
    this.anchor = this.walk.site
    this.add('pan', -36, 13, 1, () => s.cook(i))
  }
  interact() {
    const w = this.walk,
      s = this.state
    if (this.busy || s.panel) return
    const act = () => s.interact(w)
    if (w.settled || s.nearby(w) >= 0) return act()
    if (w.available) {
      const site = { x: Math.round(w.player.x), y: Math.round(w.player.y) }
      this.anchor = site
      this.add('pack', -72, 26, -1, () => s.place(w, site))
      return
    }
    if (!w.site || !s.atCamp(w)) return
    this.anchor = w.site
    if (s.setup === 1) this.add('tent', -22, -42, -1, act)
    else if (s.setup === 2) this.add('bed', -26, -34, -1, act)
    else if (s.setup === 3) {
      this.add('table', 30, -21, 1, () => {
        this.table = true
      })
      this.add('chair', -34, 25, -1, act)
    } else if (s.fire < 3 && s.wood) this.add('pit', -36, 13, 1, act)
    else if (s.lowFire && s.wood) {
      this.material = 2
      this.add('fuel', -36, 13, 1, () => s.stoke())
    } else if (s.meal !== null) act()
    else if (s.fire === 3 && s.kettle === 'packed')
      this.add('kettle', -36, 13, 1, act)
    else act()
  }
  feed(index: number) {
    if (this.state.panel !== 'fire') return
    if (this.busy) {
      if (this.pending.length < 3) this.pending.push(index)
      return
    }
    this.material = index
    this.add('fuel', -36, 13, 1, () => this.state.feed(index))
  }
  update(dt: number) {
    const job = this.jobs[0],
      p = this.walk.player
    if (!job) {
      this.knee +=
        ((this.state.panel === 'fire' ? 1 : 0) - this.knee) *
        Math.min(1, dt * 14)
      if (this.knee < 0.02) this.knee = 0
      if (p.moving || this.walk.settled) this.anchor = undefined
      return
    }
    const d = distance(p, job.target)
    if (d > 1) {
      const step = Math.min(d, dt * 145)
      p.heading = { x: (job.target.x - p.x) / d, y: (job.target.y - p.y) / d }
      p.x += p.heading.x * step
      p.y += p.heading.y * step
      p.stride += step / 8
      p.moving = true
      this.knee = 0
      return
    }
    p.moving = false
    p.heading = { x: job.face, y: 0 }
    p.x = job.target.x
    p.y = job.target.y
    job.elapsed += dt
    const t = job.elapsed
    const fuel = job.gesture === 'fuel'
    this.knee =
      (fuel ? 1 : ease(t / 0.25)) *
      (job.gesture === 'pit' || this.state.panel === 'fire'
        ? 1
        : 1 - ease((t - 0.56) / 0.25))
    this.reach = ease((t - 0.09) / 0.31) * (1 - ease((t - 0.5) / 0.24))
    if (!job.touched && t >= 0.39) {
      job.touched = true
      this.struck = fuel
      job.touch()
      if (fuel) this.walk.syncGear(this.state.setup, this.state.wood > 0)
    }
    if (t >= 0.82) {
      if (job.gesture === 'rocket' || job.gesture === 'match')
        this.anchor = undefined
      this.jobs.shift()
      this.material = -1
      this.struck = false
      this.reach = 0
      if (!this.jobs.length && this.state.panel !== 'fire') this.knee = 0
      if (!this.jobs.length && this.pending.length) {
        const next = this.pending.shift()!
        if (this.state.panel === 'fire') this.feed(next)
        else this.pending = []
      }
    }
  }
}
