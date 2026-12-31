import type Phaser from 'phaser'
import { meadowBounds, viewCenter, type Point } from './world'

type Draw = (ctx: CanvasRenderingContext2D, time: number) => void
export type SpriteArt = {
  id: string
  // Source bounds and pivot are in the original painter's pixel grid.
  bounds: [number, number, number, number]
  pivot: Point
  // Props with the same key share one still texture, painted on first use.
  texture?: string
} & ({ paint: Draw; animate?: Draw } | { paint?: never; animate: Draw })

export class WorldRenderer {
  private scene: Phaser.Scene
  private animations: Animation[] = []
  private props: Phaser.GameObjects.Image[] = []
  private layers: (() => void)[] = []
  private phases = 0
  private center: Point = viewCenter
  private distant: { image: Phaser.GameObjects.Image; x: number; y: number }[] =
    []
  // How far the lake, range and sky trail behind the camera.
  readonly far = { x: 0, y: 0 }
  constructor(scene: Phaser.Scene, bounds = meadowBounds, zoom = 1) {
    this.scene = scene
    const { x, y, width, height } = bounds
    scene.cameras.main
      .setBounds(x, y, width, height)
      .setRoundPixels(true)
      .setZoom(zoom)
    this.frameView(viewCenter)
  }

  frameView(center: Point) {
    this.center = center
    this.scene.cameras.main.centerOn(center.x, center.y)
    const v = this.view
    this.far.x = Math.round((v.x + v.width / 2 - 330) * 0.36)
    this.far.y = Math.round(Math.min(26, Math.max(0, (v.y + 250) * 0.1)))
    for (const d of this.distant)
      d.image.setPosition(d.x + this.far.x, d.y + this.far.y)
  }
  recede(image: Phaser.GameObjects.Image) {
    this.distant.push({ image, x: image.x, y: image.y })
    return image
  }
  // Whether any part of an image can be on screen, with room to move before
  // its next redraw.
  visible(image: Phaser.GameObjects.Image, margin = 40) {
    const v = this.view
    const x = image.x - image.displayOriginX,
      y = image.y - image.displayOriginY
    return (
      x < v.x + v.width + margin &&
      y < v.y + v.height + margin &&
      x + image.width > v.x - margin &&
      y + image.height > v.y - margin
    )
  }
  // The visible part of the world, clamped as the camera clamps it.
  get view() {
    const camera = this.scene.cameras.main
    const b = camera.getBounds()
    const width = camera.width / camera.zoom,
      height = camera.height / camera.zoom
    const fit = (v: number, low: number, span: number, size: number) =>
      Math.min(Math.max(v - size / 2, low), low + span - size)
    return {
      x: fit(this.center.x, b.x, b.width, width),
      y: fit(this.center.y, b.y, b.height, height),
      width,
      height,
    }
  }

  canvas(id: string, w: number, h: number) {
    const textures = this.scene.textures
    const key = 'camp/' + id
    if (textures.exists(key))
      return textures.get(key) as Phaser.Textures.CanvasTexture
    const tex = textures.createCanvas(key, w, h)
    if (!tex) throw new Error('Cannot allocate ' + key)
    // Phaser keeps a second copy of the pixels for reading back. Nothing here
    // reads them, and the panoramas alone would hold 70 MB.
    Object.assign(tex, {
      imageData: null,
      data: null,
      pixels: null,
      buffer: null,
    })
    return tex
  }

  layer(
    id: string,
    depth: number,
    paint: Draw,
    animated = false,
    bounds = meadowBounds,
  ) {
    const { width, height } = bounds
    const tex = this.canvas(id, width, height)
    const refresh = (t: number) => {
      tex.context.save()
      tex.context.clearRect(0, 0, width, height)
      paint(tex.context, t)
      tex.context.restore()
      tex.refresh()
    }
    refresh(0)

    const image = this.scene.add
      .image(bounds.x, bounds.y, tex.key)
      .setOrigin(0)
      .setDepth(depth)
    if (animated) this.track(image, refresh)
    return image
  }

  // Each drawing keeps its 15 fps rhythm, but they take turns so that no
  // single frame has to redraw everything.
  private track(
    image: Phaser.GameObjects.Image,
    draw: DrawFrame,
    ready = () => image.visible && this.visible(image),
  ) {
    const entry = { draw, ready, tick: -1, phase: (this.phases++ % 4) / 4 }
    this.animations.push(entry)
    image.once('destroy', () => {
      const index = this.animations.indexOf(entry)
      if (index >= 0) this.animations.splice(index, 1)
    })
  }

  // Move the overlay canvas only when its pixels are redrawn. Leave a margin
  // for camera motion in between animation frames. A layer with rows covers
  // that band of the distant scenery and recedes with it. Nothing is cleared
  // or uploaded while active() says there is nothing to show.
  viewLayer(
    id: string,
    depth: number,
    paint: Draw,
    active: () => boolean = () => true,
    rows?: { y: number; height: number },
  ) {
    const camera = this.scene.cameras.main
    const span = () => ({
      w: Math.ceil(camera.width / camera.zoom) + 96,
      h: rows ? rows.height : Math.ceil(camera.height / camera.zoom) + 96,
    })
    let { w, h } = span()
    const tex = this.canvas(id, w, h)
    const image = this.scene.add
      .image(0, 0, tex.key)
      .setOrigin(0)
      .setDepth(depth)
    const far = { image, x: 0, y: rows?.y ?? 0 }
    if (rows) this.distant.push(far)
    this.layers.push(() => {
      ;({ w, h } = span())
      tex.setSize(w, h)
      image.setTexture(tex.key).setOrigin(0)
    })
    const draw = (t: number) => {
      const v = this.view
      let x = Math.round(v.x + v.width / 2 - w / 2),
        y = Math.round(v.y + v.height / 2 - h / 2)
      if (rows) {
        x = far.x = x - this.far.x
        y = far.y
        image.setPosition(x + this.far.x, y + this.far.y)
      } else image.setPosition(x, y)
      const ctx = tex.context
      ctx.clearRect(0, 0, w, h)
      ctx.save()
      ctx.translate(-x, -y)
      paint(ctx, t)
      ctx.restore()
      tex.refresh()
    }
    this.track(image, draw, () => {
      const on = active()
      if (image.visible !== on) image.setVisible(on)
      return on
    })
    return image
  }
  // Call after the camera changes size.
  resize() {
    for (const fit of this.layers) fit()
    this.invalidate()
  }

  place(art: SpriteArt, feet: Point) {
    const [left, top, w, h] = art.bounds
    const name = art.texture ?? art.id
    const painted = !!art.texture && this.scene.textures.exists('camp/' + name)
    const live = this.canvas(name, w, h)
    const base =
      art.paint && art.animate ? this.canvas(art.id + '/base', w, h) : live
    if (art.paint && !painted) {
      const c = base.context
      c.clearRect(0, 0, w, h)
      c.save()
      c.translate(-left, -top)
      art.paint(c, 0)
      c.restore()
      base.refresh()
    }
    const image = this.scene.add
      .image(0, 0, live.key)
      .setOrigin((art.pivot.x - left) / w, (art.pivot.y - top) / h)
    const moveTo = ({ x, y }: Point) => {
      image.setPosition(Math.round(x), Math.round(y)).setDepth(y)
    }
    moveTo(feet)
    this.props.push(image)
    image.once('destroy', () => {
      this.props.splice(this.props.indexOf(image), 1)
    })
    const animate = art.animate
    if (animate) {
      this.track(image, (t) => {
        const ctx = live.context
        ctx.clearRect(0, 0, w, h)
        if (base !== live) ctx.drawImage(base.canvas, 0, 0)
        ctx.save()
        ctx.translate(-left, -top)
        animate(ctx, t)
        ctx.restore()
        live.refresh()
      })
    }
    return { image, moveTo }
  }

  invalidate() {
    for (const a of this.animations) a.tick = -1
  }
  render(time: number) {
    // Leave props outside the frame out of the draw list entirely.
    const { id } = this.scene.cameras.main
    for (const image of this.props)
      image.cameraFilter = this.visible(image, 4) ? 0 : id
    for (const a of this.animations) {
      const tick = Math.floor(time * 15 + a.phase)
      if (tick === a.tick) continue
      // Anything skipped stays due, so it is current when it comes into view.
      if (!a.ready()) {
        a.tick = -1
        continue
      }
      a.tick = tick
      a.draw(time)
    }
  }
}
type DrawFrame = (time: number) => void
type Animation = {
  draw: DrawFrame
  ready: () => boolean
  tick: number
  phase: number
}
