import type { WorldRenderer } from '../renderer'
import type { Point } from '../world'
import { projected } from '../elevation'
import { pines } from '../trail'
import { Raster } from '../raster'
import { crown, crownWidth, girth, trunk } from './pine'

// Pines rooted on the slope below the parking terrace, as projected roots.
// Only their tops rise into the frame, closing it off in the foreground.
const fringe = Array.from({ length: 24 }, (_, i) => {
  const near = i % 2
  const h = 250 + ((i * 61) % 80)
  const top = near ? 2196 + ((i * 47) % 40) : 2152 + ((i * 29) % 34)
  return [-44 + i * 42 + ((i * 37) % 23), top + h, h]
})
fringe.push([958, 2262, 330])

// Trees of one shape share a painting, so a tall stand costs little to load or
// keep. A crown gets a canvas of its own only while it is on screen and either
// parts around a walker behind it or takes the darkness of the ground.
export function woodland(world: WorldRenderer) {
  const spare = new Map<number, Phaser.Textures.CanvasTexture[]>()
  let owned = 0
  const trees = [
    ...pines.map(([x, y, h]) => [projected({ x, y }), h] as const),
    ...fringe.map(([x, y, h]) => [{ x, y }, h] as const),
  ].map(([feet, tall], i) => {
    // Heights in steps of 18 px, three shapes at each.
    const h = Math.round(tall / 18) * 18,
      shape = h * 3 + (i % 3)
    const half = Math.ceil(crownWidth(h)) + 12,
      foot = Math.ceil(girth(h) * 5) + 8
    const pivot = { x: 0, y: 0 }
    const root = world.place(
      {
        id: 'root' + i,
        texture: 'trunk-shape' + shape,
        bounds: [-foot, -h, foot * 2, h + 34],
        pivot,
        paint: (c) => {
          const g = new Raster(foot * 2, h + 34)
          g.translate(foot, h)
          trunk(g, h, shape)
          g.flush(c)
        },
      },
      feet,
    )
    const wide = half * 2,
      high = h + 25
    const { image } = world.place(
      {
        id: 'crown' + i,
        texture: 'crown-shape' + shape,
        bounds: [-half, -h - 10, wide, high],
        pivot,
        paint: (c) => {
          const g = new Raster(wide, high)
          g.translate(half, h + 10)
          crown(g, h, shape)
          g.flush(c)
        },
      },
      feet,
    )
    const common = image.texture as Phaser.Textures.CanvasTexture
    let own: Phaser.Textures.CanvasTexture | undefined
    function release() {
      if (!own) return
      image.setTexture(common.key)
      const list = spare.get(shape)
      if (list) list.push(own)
      else spare.set(shape, [own])
      own = undefined
      graded = 0
      for (const m of masks) m.drawn = 0
    }
    // Crowns above the rim stand in front of the bright sky and lake. Grade
    // them down to the darkness of the ground they grow from.
    const lofty = feet.y - h < 40
    let graded = 0
    const masks = [0, 1].map(() => ({
      strength: 0,
      x: 0,
      y: 0,
      // As last painted, to leave a settled crown alone.
      drawn: 0,
      atX: 0,
      atY: 0,
    }))
    return (dt: number, actors: Point[], night: number) => {
      let hideTrunk = false,
        changed = lofty && Math.abs(night - graded) > 0.02
      for (const [j, actor] of actors.entries()) {
        const mask = masks[j]
        const dx = actor.x - feet.x,
          dy = feet.y - actor.y
        const behind = dy > 0 && dy < h + 18 && Math.abs(dx) < half + 26
        if (behind && Math.abs(dx) < girth(h) + 12 && dy < h * 0.7)
          hideTrunk = true
        if (!behind && !mask.strength && !mask.drawn) continue
        if (behind) {
          mask.x = half + dx
          mask.y = h + 10 - dy - (j ? 13 : 26)
        }
        mask.strength +=
          ((behind ? 1 : 0) - mask.strength) * (1 - Math.exp(-dt * 17))
        if (mask.strength < 0.005) mask.strength = 0
        else if (mask.strength > 0.995) mask.strength = 1
        changed ||=
          Math.abs(mask.strength - mask.drawn) > 0.01 ||
          !mask.strength !== !mask.drawn ||
          (mask.strength > 0 &&
            Math.hypot(mask.x - mask.atX, mask.y - mask.atY) >= 1)
      }
      root.image.alpha +=
        ((hideTrunk ? 0.16 : 1) - root.image.alpha) * Math.min(1, dt * 12)
      if (own && !world.visible(image, 240)) return release()
      if (!changed || !world.visible(image)) return
      if (!masks[0].strength && !masks[1].strength && !(lofty && night > 0.02))
        return release()
      if (!own) {
        own =
          spare.get(shape)?.pop() ??
          world.canvas('crown-own' + owned++, wide, high)
        image.setTexture(own.key)
      }
      const c = own.context
      c.save()
      c.globalCompositeOperation = 'copy'
      c.drawImage(common.canvas, 0, 0)
      if (lofty) {
        graded = night
        const top = feet.y - h - 10
        const fall = c.createLinearGradient(0, -34 - top, 0, 44 - top)
        fall.addColorStop(0, '#070b18')
        fall.addColorStop(1, '#070b1800')
        c.globalCompositeOperation = 'source-atop'
        c.globalAlpha = night * 0.6
        c.fillStyle = fall
        c.fillRect(0, 0, wide, high)
      }
      c.globalCompositeOperation = 'destination-out'
      for (const [j, m] of masks.entries()) {
        m.drawn = m.strength
        m.atX = m.x
        m.atY = m.y
        if (!m.strength) continue
        const radius = j ? 48 : 82
        const mask = c.createRadialGradient(m.x, m.y, 0, m.x, m.y, radius)
        mask.addColorStop(0, '#000')
        mask.addColorStop(0.55, '#000e')
        mask.addColorStop(1, 'transparent')
        c.globalAlpha = m.strength * 0.94
        c.fillStyle = mask
        c.fillRect(m.x - radius, m.y - radius, radius * 2, radius * 2)
      }
      c.restore()
      own.refresh()
    }
  })
  return (dt: number, player: Point, dog: Point, night: number) => {
    const actors = [player, dog]
    for (const tree of trees) tree(dt, actors, night)
  }
}
