// Scenery is painted once from millions of one-pixel strokes. Writing them into
// memory is far quicker than a canvas call for each, with the same rounding.
type Clip = {
  // The widest fully covered span on each row, and every covered run.
  from: Int32Array
  to: Int32Array
  runs: (number[] | undefined)[]
}
type State = { ink: number; alpha: number; clip?: Clip; x: number; y: number }
type Surface = {
  createImageData(w: number, h: number): ImageData
  putImageData(data: ImageData, x: number, y: number): void
}
const inks = new Map<string, number>()
// Unpacked as 0xRRGGBBAA.
function parse(color: string) {
  let v = inks.get(color)
  if (v === undefined) {
    v = parseInt(color.length === 6 ? color + 'ff' : color, 16) >>> 0
    inks.set(color, v)
  }
  return v
}
const scale = (c: number, a: number) => {
  const p = c * a + 128
  return (p + (p >> 8)) >> 8
}

export class Raster {
  readonly width: number
  readonly height: number
  // Premultiplied, little-endian ABGR like the bytes of ImageData.
  readonly pixels: Uint32Array
  private ink = 0xff
  private alpha = 1
  private clipping?: Clip
  private x = 0
  private y = 0
  private stack: State[] = []
  private path: number[] = []
  private stale = true
  private paint = 0
  private inverse = 0
  // The ink's share of a blend, two channels to a word, with rounding.
  private low = 0
  private high = 0
  constructor(width: number, height: number) {
    this.width = width
    this.height = height
    this.pixels = new Uint32Array(width * height)
  }
  get globalAlpha() {
    return this.alpha
  }
  set globalAlpha(v: number) {
    if (!(v >= 0 && v <= 1)) return
    this.alpha = v
    this.stale = true
  }
  color(hex: string) {
    this.ink = parse(hex)
    this.stale = true
  }
  save() {
    const { ink, alpha, clipping: clip, x, y } = this
    this.stack.push({ ink, alpha, clip, x, y })
  }
  restore() {
    const s = this.stack.pop()
    if (!s) return
    this.ink = s.ink
    this.alpha = s.alpha
    this.clipping = s.clip
    this.x = s.x
    this.y = s.y
    this.stale = true
  }
  translate(x: number, y: number) {
    this.x += x
    this.y += y
  }
  beginPath() {
    this.path = []
  }
  lineTo(x: number, y: number) {
    this.path.push(x + this.x, y + this.y)
  }
  closePath() {}
  // Nonzero winding with exact horizontal and eightfold vertical coverage.
  clip() {
    const { width, height, path } = this
    const sub = 8
    const edges: [number, number, number][][] = Array.from(
      { length: height * sub },
      () => [],
    )
    for (let i = 0, j = path.length - 2; i < path.length; j = i, i += 2) {
      let ax = path[j],
        ay = path[j + 1],
        bx = path[i],
        by = path[i + 1],
        turn = 1
      if (ay === by) continue
      if (ay > by) {
        ;[ax, ay, bx, by] = [bx, by, ax, ay]
        turn = -1
      }
      const k = (bx - ax) / (by - ay)
      const last = Math.min(height * sub, Math.ceil(by * sub - 0.5))
      for (let n = Math.max(0, Math.ceil(ay * sub - 0.5)); n < last; n++)
        edges[n].push([ax + ((n + 0.5) / sub - ay) * k, turn, 0])
    }
    const clip: Clip = {
      from: new Int32Array(height),
      to: new Int32Array(height),
      runs: [],
    }
    const cover = new Float32Array(width + 2)
    for (let y = 0; y < height; y++) {
      cover.fill(0)
      let any = false
      for (let n = y * sub; n < (y + 1) * sub; n++) {
        const row = edges[n].sort((a, b) => a[0] - b[0])
        let wind = 0
        for (let i = 0; i < row.length - 1; i++) {
          wind += row[i][1]
          if (!wind) continue
          const a = Math.max(0, row[i][0]),
            b = Math.min(width, row[i + 1][0])
          if (b <= a) continue
          any = true
          // Differences of a running sum: the ends hold partial pixels.
          for (const [x, s] of [
            [a, 1],
            [b, -1],
          ]) {
            const p = Math.floor(x),
              f = x - p
            cover[p] += (s * (1 - f)) / sub
            cover[p + 1] += (s * f) / sub
          }
        }
      }
      if (!any) continue
      const runs: number[] = []
      let sum = 0,
        start = 0,
        value = 0
      for (let x = 0; x <= width; x++) {
        sum += cover[x]
        const v = x === width ? -1 : Math.round(Math.min(1, sum) * 255)
        if (v === value) continue
        if (value > 0) {
          runs.push(start, x, value)
          if (value === 255 && x - start > clip.to[y] - clip.from[y]) {
            clip.from[y] = start
            clip.to[y] = x
          }
        }
        start = x
        value = v
      }
      clip.runs[y] = runs
    }
    this.clipping = clip
  }
  private mix(alpha: number) {
    const { ink } = this
    this.paint =
      ((alpha << 24) |
        (scale((ink >>> 8) & 255, alpha) << 16) |
        (scale((ink >>> 16) & 255, alpha) << 8) |
        scale(ink >>> 24, alpha)) >>>
      0
    const rest = 255 - alpha
    this.inverse = rest + (rest >> 7)
    this.low = (((this.paint & 0xff00ff) << 8) + 0x800080) | 0
    this.high = ((this.paint & 0xff00ff00) + 0x800080) | 0
  }
  private span(row: number, a: number, b: number) {
    const { pixels, paint, inverse, low, high } = this
    if (!inverse) {
      for (let i = row + a; i < row + b; i++) pixels[i] = paint
      return
    }
    for (let i = row + a; i < row + b; i++) {
      const d = pixels[i]
      pixels[i] =
        (((Math.imul(d & 0xff00ff, inverse) + low) >>> 8) & 0xff00ff) |
        ((Math.imul((d >>> 8) & 0xff00ff, inverse) + high) & 0xff00ff00)
    }
  }
  // One pixel, by far the most common stroke.
  plot(x: number, y: number) {
    if (this.stale) {
      this.stale = false
      this.mix(Math.round((this.ink & 255) * this.alpha))
    }
    const px = (x + this.x) | 0,
      py = (y + this.y) | 0
    if (px < 0 || py < 0 || px >= this.width || py >= this.height) return
    const clip = this.clipping
    if (clip && (px < clip.from[py] || px >= clip.to[py]))
      return this.fillRect(x, y, 1, 1)
    const { pixels, inverse } = this,
      i = py * this.width + px
    if (!inverse) pixels[i] = this.paint
    else if (inverse < 256) {
      const d = pixels[i]
      pixels[i] =
        (((Math.imul(d & 0xff00ff, inverse) + this.low) >>> 8) & 0xff00ff) |
        ((Math.imul((d >>> 8) & 0xff00ff, inverse) + this.high) & 0xff00ff00)
    }
  }
  fillRect(x: number, y: number, w: number, h: number) {
    x += this.x
    y += this.y
    const a = Math.max(0, w < 0 ? x + w : x),
      b = Math.min(this.width, w < 0 ? x : x + w),
      top = Math.max(0, h < 0 ? y + h : y),
      end = Math.min(this.height, h < 0 ? y : y + h)
    if (!(a < b && top < end)) return
    if (this.stale) {
      this.stale = false
      this.mix(Math.round((this.ink & 255) * this.alpha))
    }
    if (!(this.paint >>> 24)) return
    const clip = this.clipping
    for (let j = top; j < end; j++) {
      const row = j * this.width
      if (!clip || (a >= clip.from[j] && b <= clip.to[j])) this.span(row, a, b)
      else {
        const runs = clip.runs[j]
        if (!runs) continue
        const alpha = Math.round((this.ink & 255) * this.alpha)
        for (let i = 0; i < runs.length; i += 3) {
          const u = Math.max(a, runs[i]),
            v = Math.min(b, runs[i + 1])
          if (u >= v) continue
          const part = scale(alpha, runs[i + 2])
          if (!part) continue
          this.mix(part)
          this.span(row, u, v)
        }
        this.mix(alpha)
      }
    }
  }
  // Tint only what is already painted, with an opacity for each row.
  veil(
    x: number,
    y: number,
    w: number,
    h: number,
    [r, g, b]: readonly [number, number, number],
    opacity: (y: number) => number,
  ) {
    const { pixels } = this
    const left = Math.max(0, x + this.x),
      right = Math.min(this.width, x + this.x + w)
    for (let j = 0; j < h; j++) {
      const row = y + j + this.y
      if (row < 0 || row >= this.height) continue
      const a = opacity(y + j + 0.5)
      for (let i = row * this.width + left; i < row * this.width + right; i++) {
        const d = pixels[i],
          under = d >>> 24
        if (!under) continue
        const k = (a * under) / 255
        pixels[i] =
          ((under << 24) |
            (Math.round(((d >>> 16) & 255) * (1 - a) + b * k) << 16) |
            (Math.round(((d >>> 8) & 255) * (1 - a) + g * k) << 8) |
            Math.round((d & 255) * (1 - a) + r * k)) >>>
          0
      }
    }
  }
  copyRows(from: number, to: number, rows: number) {
    const w = this.width
    this.pixels.copyWithin(to * w, from * w, (from + rows) * w)
  }
  // Hand the finished painting over in bands, so no second full copy is held.
  flush(c: Surface) {
    const band = Math.min(128, this.height)
    const data = c.createImageData(this.width, band)
    const out = new Uint32Array(data.data.buffer)
    for (let y = 0; y < this.height; y += band) {
      const from = y * this.width
      const n = Math.min(out.length, this.pixels.length - from)
      if (n < out.length) out.fill(0)
      for (let i = 0; i < n; i++) {
        const p = this.pixels[from + i],
          a = p >>> 24
        if (a === 255 || !a) out[i] = p
        else {
          const k = 255 / a
          out[i] =
            ((a << 24) |
              (Math.min(255, Math.round(((p >>> 16) & 255) * k)) << 16) |
              (Math.min(255, Math.round(((p >>> 8) & 255) * k)) << 8) |
              Math.min(255, Math.round((p & 255) * k))) >>>
            0
        }
      }
      c.putImageData(data, 0, y)
    }
  }
}
export type Ink = CanvasRenderingContext2D | Raster
