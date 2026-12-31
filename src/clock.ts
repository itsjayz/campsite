import { capture } from './capture.ts'
import { sunriseAt, type Dawn } from './sunrise.ts'
export const midnight = Date.parse('2027-01-01T00:00:00+05:30')
export const duration = 300
// Anyone arriving after this finds a quiet mountain instead of a late show.
export const lastShow = Date.parse('2027-01-01T05:30:00+05:30')
export type Mode = 'rehearsal' | 'live'
export type Timing = { mode: Mode; target: number }

export function skyAt(clock: Timing, now: number) {
  const seconds = (now - clock.target) / 1000
  const dusk = clock.mode === 'live' ? 6 * 3600 : 74
  const dark = clock.mode === 'live' ? 4.5 * 3600 : 16
  const f = Math.max(0, Math.min(1, (seconds + dusk) / (dusk - dark)))
  // The last light drains away as midnight comes and does not return.
  const last = clock.mode === 'live' ? 3 * 3600 : 18
  const g = Math.max(0, Math.min(1, (seconds + last) / (last * 0.85)))
  return {
    seconds,
    night: f * f * (3 - 2 * f),
    deep: g * g * (3 - 2 * g),
    finished: seconds >= duration,
    // No shell is launched after this moment of the show.
    last: Infinity,
  }
}

// Only a loopback recording session may substitute an accelerated clock.
export function startClock(now: number, live = true): Timing {
  return live
    ? { mode: 'live', target: midnight }
    : { mode: 'rehearsal', target: now + 100000 }
}
export function entryClock(now: number): Timing {
  return {
    mode: 'live',
    target: now < lastShow ? Math.max(midnight, now) : midnight,
  }
}
export class Evening {
  clock: Timing
  sky: ReturnType<typeof skyAt>
  // Set from first light until night is asked for again.
  dawn: Dawn | null = null
  private risen = 0
  private from = { night: 1, deep: 1, seconds: 0 }
  private fresh = false
  private entered = false
  constructor() {
    const now = Date.now()
    this.fresh =
      capture && new URLSearchParams(location.search).get('clock') !== 'live'
    this.clock = startClock(now, !this.fresh)
    this.sky = skyAt(this.clock, now)
    this.update()
  }
  rehearse(lead: number, morning = false) {
    this.fresh = false
    this.dawn = null
    this.clock = { mode: 'rehearsal', target: Date.now() + lead * 1000 }
    this.update()
    if (morning) this.sunrise(1000)
    this.entered = true
  }
  update() {
    this.sky = skyAt(this.clock, Date.now())
    if (this.dawn) {
      const { night, deep, seconds } = this.from
      this.dawn = sunriseAt((Date.now() - this.risen) / 1000, night, deep)
      // Shells already in the air finish. The rest of the show is over.
      this.sky.night = this.dawn.night
      this.sky.deep = this.dawn.deep
      this.sky.last = seconds
    }
    if (!this.entered && this.clock.mode === 'live' && this.sky.seconds >= 0)
      this.sky = { ...this.sky, seconds: -2, finished: false }
  }
  // Begin the sunrise from whatever the sky looks like now.
  sunrise(age = 0) {
    const { night, deep, seconds } = this.sky
    this.from = { night, deep, seconds }
    this.risen = Date.now() - age * 1000
    this.dawn = sunriseAt(age, night, deep)
    this.update()
  }
  nightfall() {
    this.dawn = null
    this.update()
  }
  arrive() {
    if (this.entered) return
    this.entered = true
    if (this.fresh) this.rehearse(100)
    else {
      this.clock = entryClock(Date.now())
      this.update()
    }
  }
  get label() {
    if (this.dawn)
      return this.dawn.done ? 'New Year morning' : 'Sunrise · 1 January 2027'
    if (this.clock.mode === 'rehearsal') return 'Rehearsal · Midnight IST'
    if (this.sky.finished) return 'Midnight show · Ended'
    if (this.clock.target > midnight) return 'New Year fireworks · 5 minutes'
    return this.sky.seconds < 0
      ? 'Fireworks · 1 Jan · 12 AM IST'
      : 'Live · Midnight IST'
  }
}
