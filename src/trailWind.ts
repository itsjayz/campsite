import { pathPoint } from './assets/steps'
import { projected } from './elevation'
import { brush, random } from './pixels'
import { paths } from './trail'

const { sin, cos, hypot, abs, min, max, floor } = Math

// Resample the painted curves by arc length so the gusts carry through
// bends and changes of grade without speeding up at longer segments.
function stream(path: number[][]) {
  const points = [projected(pathPoint(path, 0, 0))]
  for (let i = 0; i < path.length - 1; i++) {
    for (let j = 1; j <= 120; j++) {
      const p = projected(pathPoint(path, i, j / 120))
      const last = points.at(-1)!
      const dx = p.x - last.x,
        dy = p.y - last.y,
        len = hypot(dx, dy)
      for (let k = 2; k <= len; k += 2)
        points.push({ x: last.x + (k * dx) / len, y: last.y + (k * dy) / len })
    }
  }
  const length = (points.length - 1) * 2
  function at(s: number, side = 0) {
    const n = min(points.length - 2, max(0, floor(s / 2)))
    const p = points[n],
      next = points[n + 1]
    const a = points[max(0, n - 6)],
      b = points[min(n + 6, points.length - 1)]
    const angle = Math.atan2(b.y - a.y, b.x - a.x)
    const dx = cos(angle),
      dy = sin(angle),
      t = min(1, max(0, s / 2 - n))
    return {
      x: p.x + t * (next.x - p.x) - dy * side,
      y: p.y + t * (next.y - p.y) + dx * side,
      dx,
      dy,
    }
  }
  return { length, at }
}

export function trailWind(
  listener: { x: number; y: number },
  report: (value: number) => void,
) {
  const r = random(732)
  const channels = paths.slice(0, 6).map(stream)
  const [trunk, left, right, , branch] = channels
  const join = trunk.length + (left.length + right.length) * 0.5
  const offsets = [
    0,
    trunk.length,
    trunk.length,
    join,
    join,
    join + branch.length,
  ]
  const lanes = channels.map(({ length, at }, i) => {
    const tufts = Array.from({ length: floor(length / 4) }, () => {
      const s = r(length)
      return { ...at(s, (r() < 0.5 ? -1 : 1) * (46 + r(42))), s, h: 6 + r(10) }
    }).filter((p) => p.y > 395)
    return { at, length, tufts, offset: offsets[i] }
  })
  return (c: CanvasRenderingContext2D, time: number) => {
    const { dot, line } = brush(c)
    const matrix = c.getTransform()
    const onScreen = (x: number, y: number) =>
      x + matrix.e > -60 &&
      x + matrix.e < c.canvas.width + 60 &&
      y + matrix.f > -60 &&
      y + matrix.f < c.canvas.height + 60
    const ear = projected(listener)
    let strength = 0
    const spacing = 1720,
      front = time * 149 + 35
    for (const { at, length, tufts, offset } of lanes) {
      c.globalAlpha = 1
      const head = (front - offset) % spacing
      for (const p of tufts) {
        if (!onScreen(p.x, p.y)) continue
        const phase = ((p.s - head) * 2 * Math.PI) / spacing
        const gust = max(0, cos(phase)) ** 34
        const lean = p.dx * p.h * (0.14 + 0.75 * gust)
        for (let j = -1; j <= 1; j++) {
          const x = p.x + j * 3,
            y = p.y + sin(j + p.s) * 2
          line(
            gust > 0.48 ? 'c8b98063' : 'ad9c6634',
            x,
            y,
            x + lean * 0.28,
            y - p.h * 0.45,
            x + lean + j * 1.4,
            y - p.h * (0.84 - 0.16 * gust),
          )
        }
      }
      for (let s = head - 2 * spacing; s < length + 90; s += spacing) {
        if (s < 0) continue
        const center = at(s)
        if (center.y < 353 || !onScreen(center.x, center.y)) continue
        strength = max(
          strength,
          1 - hypot(center.x - ear.x, center.y - ear.y) / 270,
        )
        const fade = min(
          1,
          s / 35,
          (length + 75 - s) / 65,
          (center.y - 353) / 50,
        )
        if (fade <= 0) continue
        for (let j = 0; j < 2; j++) {
          const lead = s - j * 29
          const side = (u: number) =>
            15 * (j - 0.5) + 11 * sin(0.033 * u + j * 0.85 + time * 1.7)
          c.globalAlpha = fade * (0.19 + 0.055 * sin(time * 4 + j))
          for (let k = 0; k < 19; k++) {
            const u = lead - k * 4
            if (u > length || u < 4) continue
            const a = at(u, side(u)),
              b = at(u - 4, side(u - 4))
            line(
              k < 4 || k > 14 ? 'dae6dd50' : 'e2ecdac4',
              a.x,
              a.y - 9,
              b.x,
              b.y - 9,
            )
          }
          if (lead < 0 || lead > length) continue
          const p = at(lead, side(lead)),
            flutter = sin(7 * time + j * 3)
          const x = p.x,
            y = p.y - 9 - 6 * flutter
          c.globalAlpha = fade * 0.42
          dot(x - 1, y, 'ceb578', 4, 1 + abs(flutter) * 2)
          line('b99958', x - 2, y + flutter * 2, x + 2, y - flutter * 2)
        }
      }
    }
    report(strength)
  }
}
