import { Raster, type Ink } from './raster.ts'

export function random(seed: number) {
  return (n = 1) =>
    ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296) * n
}
export function brush(c: Ink) {
  const { round, abs, max, sqrt } = Math
  const raster = c instanceof Raster ? c : undefined
  let last = ''
  function dot(x: number, y: number, color: string, w = 1, h = 1) {
    if (color !== last) {
      if (raster) raster.color(color)
      else (c as CanvasRenderingContext2D).fillStyle = '#' + color
      last = color
    }
    if (raster && w === 1 && h === 1) raster.plot(round(x), round(y))
    else c.fillRect(round(x), round(y), round(w), round(h))
  }
  function oval(x: number, y: number, w: number, h: number, color: string) {
    for (let i = -Math.floor(h); i <= h; i++) {
      const d = round(w * sqrt(1 - (i / (h + 0.3)) ** 2))
      dot(x - d, y + i, color, 2 * d + 1)
    }
  }
  function line(color: string, x: number, y: number, ...points: number[]) {
    for (let i = 0; i < points.length; i += 2) {
      const dx = points[i] - x,
        dy = points[i + 1] - y,
        n = max(abs(dx), abs(dy), 1)
      for (let j = 0; j <= n; j++)
        dot(x + (j * dx) / n, y + (j * dy) / n, color)
      x += dx
      y += dy
    }
  }
  function poly(color: string, ...p: number[]) {
    const ys = p.filter((_, i) => i % 2)
    for (let y = Math.ceil(Math.min(...ys)); y < Math.max(...ys); y++) {
      const xs: number[] = []
      for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) {
        const a = p[i + 1],
          b = p[j + 1]
        if (a > y != b > y)
          xs.push(round(p[i] + ((y - a) * (p[j] - p[i])) / (b - a)))
      }
      xs.sort((a, b) => a - b)
      for (let i = 0; i < xs.length; i += 2)
        dot(xs[i], y, color, xs[i + 1] - xs[i] + 1)
    }
  }
  return { dot, oval, line, poly }
}
