import type { Point } from './world.ts'

// Drop measures vertical displacement below the summit in projected pixels.
export type Rise = {
  top: number
  foot: number
  drop: number
  stairs: number[]
  count: number
}
export const rises: Rise[] = [
  { top: 500, foot: 612, drop: 112, stairs: [245, 554], count: 16 },
  { top: 824, foot: 922, drop: 98, stairs: [183, 680], count: 14 },
  { top: 1500, foot: 1584, drop: 84, stairs: [278], count: 12 },
]
export const totalDrop = rises.reduce((sum, r) => sum + r.drop, 0)
export const halfWidth = 50
export const lateral = (r: Rise, x: number) =>
  Math.min(...r.stairs.map((a) => Math.abs(x - a)))
export function lip(r: Rise, x: number) {
  const f = Math.max(0, Math.min(1, (lateral(r, x) - halfWidth - 9) / 88))
  return (
    r.top +
    f *
      (17 +
        13 * Math.sin(x / 57 + r.top) +
        9 * Math.sin(x / 23) +
        4 * Math.cos(x / 8))
  )
}
export function flight(r: Rise, p: Point) {
  return p.y >= r.top && p.y <= r.foot && lateral(r, p.x) <= halfWidth
}
export function offset(p: Point, smooth = false) {
  let z = 0
  for (const r of rises) {
    if (flight(r, p)) {
      const t = ((p.y - r.top) / (r.foot - r.top)) * r.count
      // Walk across each tread before transferring weight to the next one.
      const f = Math.min(1, Math.max(0, ((t % 1) - 0.25) * 2))
      z +=
        (r.drop / r.count) * (smooth ? t : Math.floor(t) + f * f * (3 - 2 * f))
    } else if (p.y > lip(r, p.x)) z += r.drop
  }
  return z
}
export function grade(p: Point) {
  return rises.some((r) => flight(r, p)) ? 1 : 0
}
export function projected(p: Point, smooth = false) {
  return { x: p.x, y: p.y + offset(p, smooth) }
}

// Slide along ledges and stringers. Only a landing permits changing decks.
export function constrain(p: Point, q: Point, radius: number) {
  for (const r of rises) {
    if (q.y < r.top - 32 || q.y > r.foot + 12) continue
    const pad = radius * 0.62
    for (const a of r.stairs) {
      const dx = q.x - a,
        side = Math.sign(dx)
      if (
        Math.abs(dx) < halfWidth + radius &&
        q.y > r.top - pad &&
        q.y < r.foot + pad
      ) {
        if (Math.abs(p.x - a) <= halfWidth) {
          q.x = a + side * Math.min(Math.abs(dx), halfWidth - radius)
        } else if (p.y <= r.top - pad) q.y = r.top - pad
        else if (p.y >= r.foot + pad) q.y = r.foot + pad
        else q.x = a + side * (halfWidth + radius)
      }
    }
    if (lateral(r, q.x) <= halfWidth) continue
    const fromAbove = p.y <= lip(r, p.x)
    const edge = lip(r, q.x)
    q.y = fromAbove ? Math.min(q.y, edge - pad) : Math.max(q.y, edge + pad)
  }
  return q
}
