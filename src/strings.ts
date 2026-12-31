import { random } from './pixels.ts'

// A plucked steel string on a wooden body, worked out once per pitch and then
// played back as a sample. The string is a tuned delay loop: every pass loses
// a little level and more of its brightness, as a real string does. The body
// is a bank of short resonances, which is most of what makes it sound wooden.
const body: [hz: number, ring: number, level: number][] = [
  [101, 0.075, 0.5],
  [198, 0.06, 0.62],
  [231, 0.045, 0.34],
  [292, 0.036, 0.25],
  [405, 0.03, 0.33],
  [548, 0.024, 0.25],
  [736, 0.019, 0.22],
  [1040, 0.014, 0.19],
  [1510, 0.01, 0.17],
  [2280, 0.007, 0.15],
  [3300, 0.005, 0.11],
]
const TAU = Math.PI * 2

// Pole of the loop filter that leaves 3 kHz ringing for the given time.
function damping(f: number, rate: number, g: number, ring: number) {
  const w = (TAU * 3000) / rate
  const want = 10 ** (-3 / (f * ring)) / g
  let low = 0,
    high = 0.96
  for (let i = 0; i < 30; i++) {
    const p = (low + high) / 2
    const got = (1 - p) / Math.sqrt(1 - 2 * p * Math.cos(w) + p * p)
    if (got > want) low = p
    else high = p
  }
  return low
}
function loop(
  out: Float32Array,
  f: number,
  rate: number,
  decay: number,
  level: number,
  seed: number,
) {
  const g = 10 ** (-3 / (f * decay))
  const p = damping(f, rate, g, Math.min(1.15, decay * 0.3))
  // The filter must dull the overtones, not shorten the note itself.
  const tone =
    (1 - p) / Math.sqrt(1 - 2 * p * Math.cos((TAU * f) / rate) + p * p)
  const keep = Math.min(0.99995, g / tone)
  // What the filter does not delay is split into whole samples and an allpass,
  // so every fret is in tune.
  const w = (TAU * f) / rate
  const lag = Math.atan2(p * Math.sin(w), 1 - p * Math.cos(w)) / w
  const period = rate / f - lag
  const whole = Math.floor(period - 0.35),
    part = period - whole
  const a = Math.sin(((1 - part) * w) / 2) / Math.sin(((1 + part) * w) / 2)
  // A finger or soft pick near the sound hole: a rounded push with a little
  // scrape, cancelled where the string is held.
  const line = new Float32Array(whole)
  const r = random(seed)
  const push = Math.exp((-TAU * 1650) / rate)
  const spot = Math.max(2, Math.round(whole * 0.19))
  let soft = 0
  const shape = new Float32Array(whole)
  for (let i = 0; i < whole; i++) {
    const scrape = (r(2) - 1) * 0.035 * Math.exp(-i / (rate * 0.0016))
    soft = soft * push + (i < 3 ? 1 : 0) + scrape
    shape[i] = soft
  }
  let mean = 0
  for (let i = 0; i < whole; i++) {
    line[i] = shape[i] - 0.92 * shape[(i - spot + whole) % whole]
    mean += line[i] / whole
  }
  // A real string is never plucked as one clean spike. Spread the push over
  // the whole length without changing how loud each overtone is.
  for (const [part, k] of [
    [0.031, 0.62],
    [0.083, 0.58],
    [0.19, 0.5],
  ]) {
    const m = Math.max(1, Math.round(whole * part))
    const from = line.slice(),
      old = new Float32Array(whole)
    for (let i = 0; i < whole * 12; i++) {
      const n = i % whole,
        b = (n - m + whole) % whole
      old[n] = line[n] = -k * from[n] + from[b] + k * old[b]
    }
  }
  for (let i = 0; i < whole; i++) line[i] -= mean
  let at = 0,
    lp = 0,
    x1 = 0,
    y1 = 0
  for (let i = 0; i < out.length; i++) {
    const v = line[at]
    out[i] += v * level
    lp = (1 - p) * v + p * lp
    const y = a * lp + x1 - a * y1
    x1 = lp
    y1 = y
    line[at] = y * keep
    if (++at === whole) at = 0
  }
}

export function pluck(f: number, rate: number, seconds = 4) {
  const raw = new Float32Array(Math.floor(rate * seconds))
  // Low strings ring longest. The string swings in two directions that decay
  // at different speeds, a hair apart in pitch.
  const decay = Math.max(4.4, Math.min(7.5, 8.4 - f / 110))
  const seed = Math.round(f * 100)
  loop(raw, f, rate, decay, 0.72, seed)
  loop(raw, f * 1.00045, rate, decay * 0.42, 0.34, seed + 1)
  const out = new Float32Array(raw.length)
  for (let i = 0; i < raw.length; i++) out[i] = raw[i] * 0.5
  for (const [hz, ring, level] of body) {
    const k = Math.exp(-1 / (ring * rate)),
      w = (TAU * hz) / rate
    const b1 = 2 * k * Math.cos(w),
      b2 = -k * k,
      // Unit gain at the resonance
      b0 = (1 - k) * Math.sqrt(1 - 2 * k * Math.cos(2 * w) + k * k) * level * 2.4
    let y1 = 0,
      y2 = 0
    for (let i = 0; i < raw.length; i++) {
      const y = b0 * raw[i] + b1 * y1 + b2 * y2
      y2 = y1
      y1 = y
      out[i] += y
    }
  }
  // Even loudness from string to string, a clean start and a silent end.
  let power = 0
  const heard = Math.floor(rate * 0.4)
  for (let i = 0; i < heard; i++) power += out[i] * out[i]
  const gain = 0.115 / Math.sqrt(power / heard)
  const fade = Math.floor(rate * 0.5)
  for (let i = 0; i < out.length; i++) {
    const end = Math.min(1, (out.length - 1 - i) / fade)
    out[i] *= gain * Math.min(1, i / 24) * end
  }
  return out
}

// How a hand crosses the strings: when each one sounds and how hard. Down
// strokes start on the bass, up strokes brush back over the thin strings.
export function stroke(
  strings: readonly (number | null)[],
  up: boolean,
  chance: () => number = Math.random,
) {
  const played = strings.flatMap((note, string) =>
    note === null ? [] : [{ note, string }],
  )
  const order = up ? played.slice(-4).reverse() : played
  let at = 0
  return order.map(({ note, string }, i) => {
    const hit = {
      note,
      string,
      at,
      level:
        (up ? 0.62 - i * 0.07 : 1 - Math.abs(i - 1) * 0.055) *
        (0.92 + chance() * 0.14),
    }
    at += (up ? 0.009 : 0.0135 - i * 0.0009) * (0.8 + chance() * 0.45)
    return hit
  })
}
