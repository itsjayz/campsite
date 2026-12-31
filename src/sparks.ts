// A small light buffer. Thousands of sparks add up in plain numbers, so where
// they crowd together the colour burns out to white, as film and eyes see it.
export type Ray = readonly [number, number, number]

export class Sparks {
  private light = new Float32Array(0)
  private canvas?: HTMLCanvasElement
  private ink!: CanvasRenderingContext2D
  private image!: ImageData
  private haze!: CanvasRenderingContext2D
  private wide = 0
  private tall = 0
  private x = 0
  private y = 0
  private w = 0
  private h = 0
  private left = 0
  private right = 0
  private top = 0
  private bottom = 0

  // Start an empty window of the world, w by h pixels.
  open(x: number, y: number, w: number, h: number) {
    if (!this.canvas || w > this.wide || h > this.tall) {
      this.wide = Math.max(this.wide, w)
      this.tall = Math.max(this.tall, h)
      this.canvas = document.createElement('canvas')
      this.canvas.width = this.wide
      this.canvas.height = this.tall
      this.ink = this.canvas.getContext('2d', { willReadFrequently: true })!
      this.image = this.ink.createImageData(this.wide, this.tall)
      this.light = new Float32Array(this.wide * this.tall * 3)
      const soft = document.createElement('canvas')
      soft.width = Math.ceil(this.wide / 6) + 2
      soft.height = Math.ceil(this.tall / 6) + 2
      this.haze = soft.getContext('2d', { willReadFrequently: true })!
      this.haze.globalCompositeOperation = 'copy'
    }
    this.x = Math.round(x)
    this.y = Math.round(y)
    this.w = w
    this.h = h
    this.left = w
    this.top = h
    this.right = this.bottom = -1
  }
  // One pixel of light. Colours run from 0 to 255 and may add up past that.
  add(px: number, py: number, c: Ray, a: number) {
    const x = Math.floor(px + 0.5) - this.x,
      y = Math.floor(py + 0.5) - this.y
    if (x < 0 || y < 0 || x >= this.w || y >= this.h) return
    if (x < this.left) this.left = x
    if (x > this.right) this.right = x
    if (y < this.top) this.top = y
    if (y > this.bottom) this.bottom = y
    const i = (y * this.wide + x) * 3,
      { light } = this
    light[i] += c[0] * a
    light[i + 1] += c[1] * a
    light[i + 2] += c[2] * a
  }
  dot(x: number, y: number, c: Ray, a: number) {
    this.add(x, y, c, a)
    this.add(x + 1, y, c, a)
    this.add(x, y + 1, c, a)
    this.add(x + 1, y + 1, c, a)
  }
  // One star's trail: n points along its path, brighter toward the head. With
  // a crumble key, old trails break up into separate glints.
  streak(
    px: number,
    py: number,
    vx: number,
    vy: number,
    n: number,
    along: Float32Array,
    sag: Float32Array,
    dim: Float32Array,
    c: Ray,
    a: number,
    crumble = -1,
  ) {
    const { light, wide, w, h } = this
    const ox = px - this.x + 0.5,
      oy = py - this.y + 0.5
    const r = c[0] * a,
      g = c[1] * a,
      b = c[2] * a
    let { left, right, top, bottom } = this
    for (let j = 0; j < n; j++) {
      if (crumble >= 0 && ((j * 7 + crumble) & 7) < 3) continue
      const x = Math.floor(ox + vx * along[j]),
        y = Math.floor(oy + vy * along[j] + sag[j])
      if (x < 0 || y < 0 || x >= w || y >= h) continue
      if (x < left) left = x
      if (x > right) right = x
      if (y < top) top = y
      if (y > bottom) bottom = y
      const i = (y * wide + x) * 3,
        k = dim[j]
      light[i] += r * k
      light[i + 1] += g * k
      light[i + 2] += b * k
    }
    this.left = left
    this.right = right
    this.top = top
    this.bottom = bottom
  }
  // Paint the window and leave the buffer empty for the next drawing.
  close(c: CanvasRenderingContext2D) {
    const { left, top, right, bottom, light, wide } = this
    if (right < left) return
    const { data } = this.image
    for (let y = top; y <= bottom; y++) {
      let i = (y * wide + left) * 3,
        j = (y * wide + left) * 4
      for (let x = left; x <= right; x++, i += 3, j += 4) {
        let r = light[i],
          g = light[i + 1],
          b = light[i + 2]
        const m = r > g ? (r > b ? r : b) : g > b ? g : b
        if (m) light[i] = light[i + 1] = light[i + 2] = 0
        if (m < 1) {
          data[j + 3] = 0
          continue
        }
        // What will not fit in one channel spills into the others.
        const spill = m > 255 ? (m - 255) * 0.2 : 0
        r += spill
        g += spill
        b += spill
        const a = m > 255 ? 255 : m,
          k = 255 / a
        data[j] = r * k
        data[j + 1] = g * k
        data[j + 2] = b * k
        data[j + 3] = a
      }
    }
    const w = right - left + 1,
      h = bottom - top + 1
    this.ink.putImageData(this.image, 0, 0, left, top, w, h)
    // A blurred copy underneath: bright crowds of sparks light the air.
    const sw = Math.ceil(w / 6),
      sh = Math.ceil(h / 6)
    this.haze.drawImage(this.canvas!, left, top, w, h, 1, 1, sw, sh)
    c.imageSmoothingEnabled = true
    c.globalAlpha = 0.6
    c.drawImage(
      this.haze.canvas,
      0,
      0,
      sw + 2,
      sh + 2,
      this.x + left - w / sw,
      this.y + top - h / sh,
      w + (2 * w) / sw,
      h + (2 * h) / sh,
    )
    c.globalAlpha = 1
    c.drawImage(
      this.canvas!,
      left,
      top,
      w,
      h,
      this.x + left,
      this.y + top,
      w,
      h,
    )
  }
}
