import { capture } from './capture.ts'
export const midnight = Date.parse('2027-01-01T00:00:00+05:30')
export const duration = 300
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
  }
}

// Only a loopback recording session may substitute an accelerated clock.
export function startClock(now: number, live = true): Timing {
  return live
    ? { mode: 'live', target: midnight }
    : { mode: 'rehearsal', target: now + 100000 }
}
export function entryClock(now: number): Timing {
  return { mode: 'live', target: Math.max(midnight, now) }
}
export class Evening {
  clock: Timing
  sky: ReturnType<typeof skyAt>
  morning = false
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
    this.morning = morning
    this.clock = { mode: 'rehearsal', target: Date.now() + lead * 1000 }
    this.update()
    this.entered = true
  }
  update() {
    this.sky = this.morning
      ? { night: 0, deep: 0, seconds: 21600, finished: true }
      : skyAt(this.clock, Date.now())
    if (!this.entered && this.clock.mode === 'live' && this.sky.seconds >= 0)
      this.sky = { ...this.sky, seconds: -2, finished: false }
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
    if (this.morning) return 'Morning · Rehearsal'
    if (this.clock.mode === 'rehearsal') return 'Rehearsal · Midnight IST'
    if (this.sky.finished) return 'Midnight show · Ended'
    if (this.clock.target > midnight) return 'New Year fireworks · 5 minutes'
    return this.sky.seconds < 0
      ? 'Fireworks · 1 Jan · 12 AM IST'
      : 'Live · Midnight IST'
  }
}
