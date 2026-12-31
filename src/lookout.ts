import type { Point } from './world'
import { random, brush } from './pixels'
import { paint } from './art'

import { lens, smooth } from './perspective'

type Image = Phaser.GameObjects.Image

// Ground is sampled on the inclined plane. Trees, props, rider and dog
// stay upright, with distance scale computed at their individual feet.
export class Lookout {
  private panorama = document.createElement('canvas')
  private display: Image
  private context: CanvasRenderingContext2D
  private floor: Image[] = []
  private upright: Image[] = []
  private zoom: number
  constructor(scene: Phaser.Scene, zoom: number) {
    this.zoom = zoom
    const texture = scene.textures.createCanvas('sightline', 640, 360)!
    this.context = texture.context
    this.context.imageSmoothingEnabled = false
    this.display = scene.add
      .image(320, 180, texture.key)
      .setScrollFactor(0)
      .setScale(1 / zoom)
      .setDepth(5000)
      .setVisible(false)
    this.panorama.width = 640
    this.panorama.height = 480
    const sky = this.panorama.getContext('2d')!
    sky.translate(0, 120)
    paint(sky)
    sky.resetTransform()
    const { dot } = brush(sky),
      r = random(559)
    for (let i = 0; i < 12; i++)
      dot(
        0,
        i * 10,
        [
          '171e37',
          '1b2240',
          '1d2442',
          '202746',
          '232948',
          '262c4c',
          '282d50',
          '2a2f54',
          '2c3156',
          '2e3359',
          '30355c',
          '30355c',
        ][i],
        640,
        10,
      )
    for (let i = 0; i < 165; i++) dot(r(640), r(120), 'e8edff8c')
  }
  ground(image: Image) {
    this.floor.push(image)
  }
  sprite(image: Image) {
    this.upright.push(image)
  }

  render(center: Point, tilt: number) {
    this.display.visible = tilt > 0.001
    if (!this.display.visible) return
    const c = this.context
    const { row, ground, scale } = lens(center, tilt, this.zoom)
    const horizon = row(0)
    const width = 780
    const left = Math.round((640 - width) / 2 - (center.x - 450) * 0.09)
    c.fillStyle = '#30355c'
    c.fillRect(0, 0, 640, 360)
    c.drawImage(this.panorama, left, Math.round(horizon) - 266, width, 480)
    const drawPlane = (image: Image) => {
      if (!image.visible || !image.alpha) return
      const source = image.texture.getSourceImage() as HTMLCanvasElement
      const end =
        image.y + image.height >= ground(360)
          ? 360
          : Math.ceil(row(image.y + image.height))
      if (image.y > ground(360)) return
      const limit = -250 + 140 * smooth(tilt * 2)
      const start = Math.max(0, Math.floor(row(Math.max(limit, image.y))))
      for (let v = start; v < end; v++) {
        const y = ground(v + 0.5)
        const sy = Math.floor(y - image.y)
        if (sy < 0 || sy >= image.height) continue
        const z = this.zoom * scale(y)
        const x = 320 + (image.x - center.x) * z
        const w = image.width * z
        c.globalAlpha =
          image.alpha * (1 - smooth(tilt * 2) * (1 - smooth((y + 110) / 96)))
        c.drawImage(source, 0, sy, image.width, 1, x, v, w, 1)
        if (image.depth === -5) {
          if (x > 0) {
            c.fillStyle = '#1b263e'
            c.fillRect(0, v, x + 1, 1)
          }
          if (x + w < 640) {
            c.fillStyle = '#2b3847'
            c.fillRect(x + w - 1, v, 641 - x - w, 1)
          }
        }
      }
      c.globalAlpha = 1
    }
    for (const layer of this.floor) if (layer.depth < 0) drawPlane(layer)
    this.upright.sort((a, b) => a.depth - b.depth)
    for (const image of this.upright) {
      if (!image.visible) continue
      const z = this.zoom * scale(image.y)
      if (z <= 0) continue
      const x = 320 + (image.x - center.x) * z
      const y = row(image.y)
      const w = image.width * z,
        h = image.height * z
      if (y + h < 0 || y - h > 360 || x + w < 0 || x - w > 640) continue
      c.globalAlpha = image.alpha
      c.drawImage(
        image.texture.getSourceImage() as HTMLCanvasElement,
        Math.round(x - w * image.originX),
        Math.round(y - h * image.originY),
        Math.round(w),
        Math.round(h),
      )
    }
    c.globalAlpha = 1
    for (const layer of this.floor) if (layer.depth >= 0) drawPlane(layer)
  }
}
