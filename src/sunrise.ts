// The sunrise as a pure timeline, so the light, the birds and the dog agree on
// the moment. Every value runs from 0 to 1.
export const rise = 64
// The disc clears the ridge.
export const sunUp = 41

export type Dawn = {
  // Seconds since first light.
  age: number
  night: number
  deep: number
  stars: number
  // Pink and orange behind the peaks, then the clear morning over it.
  glow: number
  day: number
  mist: number
  // How far the light has come down the mountains.
  peaks: number
  sun: number
  // Sunlight reaching camp.
  warm: number
  // The campfire dying down as daylight takes over from it.
  embers: number
  done: boolean
}
const between = (t: number, from: number, to: number) => {
  const f = Math.max(0, Math.min(1, (t - from) / (to - from)))
  return f * f * (3 - 2 * f)
}
export function sunriseAt(age: number, night = 1, deep = 1): Dawn {
  return {
    age,
    night: night * (1 - between(age, 5, 48)),
    deep: deep * (1 - between(age, 0, 24)),
    stars: night * (1 - between(age, 2, 22)),
    glow: between(age, 2, 24),
    day: between(age, 38, rise),
    mist: between(age, 2, 18) * (1 - 0.78 * between(age, 44, rise)),
    peaks: between(age, 18, 46),
    sun: between(age, 28, 60),
    warm: between(age, 34, rise),
    embers: between(age, 24, 47),
    done: age >= rise,
  }
}
