import type Phaser from 'phaser'
import { meadowBounds, viewCenter, type Point } from './world'

type Draw = (ctx: CanvasRenderingContext2D, time: number) => void
export type SpriteArt = {
  id: string
  // Source bounds and pivot are in the original painter's pixel grid.
  bounds: [number, number, number, number]
  pivot: Point
} & ({ paint: Draw; animate?: Draw } | { paint?: never; animate: Draw })

export class WorldRenderer {
  private scene: Phaser.Scene
  private animations: DrawFrame[] = []
  private frame = -1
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

  private texture(id: string, w: number, h: number) {
    const textures = this.scene.textures
    const key = 'camp/' + id
    if (textures.exists(key))
      return textures.get(key) as Phaser.Textures.CanvasTexture
    const tex = textures.createCanvas(key, w, h)
    if (!tex) throw new Error('Cannot allocate ' + key)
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
    const tex = this.texture(id, width, height)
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

  private track(image: Phaser.GameObjects.Image, draw: DrawFrame) {
    this.animations.push(draw)
    image.once('destroy', () => {
      const index = this.animations.indexOf(draw)
      if (index >= 0) this.animations.splice(index, 1)
    })
  }

  // Move the overlay canvas only when its pixels are redrawn. Leave a margin
  // for camera motion in between animation frames.
  viewLayer(id: string, depth: number, paint: Draw) {
    const camera = this.scene.cameras.main
    const w = Math.ceil(camera.width / camera.zoom) + 96
    const h = Math.ceil(camera.height / camera.zoom) + 96
    const tex = this.texture(id, w, h)
    const image = this.scene.add
      .image(0, 0, tex.key)
      .setOrigin(0)
      .setDepth(depth)
    this.animations.push((t) => {
      const v = this.view
      const x = Math.round(v.x + v.width / 2 - w / 2)
      const y = Math.round(v.y + v.height / 2 - h / 2)
      image.setPosition(x, y)
      const ctx = tex.context
      ctx.clearRect(0, 0, w, h)
      ctx.save()
      ctx.translate(-x, -y)
      paint(ctx, t)
      ctx.restore()
      tex.refresh()
    })
  }

  place(art: SpriteArt, feet: Point) {
    const [left, top, w, h] = art.bounds
    const live = this.texture(art.id, w, h)
    const base =
      art.paint && art.animate ? this.texture(art.id + '/base', w, h) : live
    if (art.paint) {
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
    this.frame = -1
  }
  render(time: number) {
    const frame = Math.floor(time * 15)
    if (frame !== this.frame) {
      this.frame = frame
      for (const draw of this.animations) draw(time)
    }
  }
}
type DrawFrame = (time: number) => void
