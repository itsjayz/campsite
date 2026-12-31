import type { WorldRenderer } from '../renderer'
import type { Point } from '../world'
import { projected } from '../elevation'
import { pines } from '../trail'
import { crown, crownWidth, girth, trunk } from './pine'

// Paint a few individuals per height and share them, so a tall stand costs
// no more to load than the old one.
const painted = new Map<string, HTMLCanvasElement>()
function shared(
  key: string,
  w: number,
  h: number,
  paint: (c: CanvasRenderingContext2D) => void,
) {
  let canvas = painted.get(key)
  if (!canvas) {
    canvas = document.createElement('canvas')
    canvas.width = w
    canvas.height = h
    paint(canvas.getContext('2d')!)
    painted.set(key, canvas)
  }
  return canvas
}

// Pines rooted on the slope below the parking terrace, as projected roots.
// Only their tops rise into the frame, closing it off in the foreground.
const fringe = Array.from({ length: 24 }, (_, i) => {
  const near = i % 2
  const h = 250 + ((i * 61) % 80)
  const top = near ? 2196 + ((i * 47) % 40) : 2152 + ((i * 29) % 34)
  return [-44 + i * 42 + ((i * 37) % 23), top + h, h]
})
fringe.push([958, 2262, 330])

// Keep an immutable copy of each painted crown. Only touch nearby crowns,
// and erase only the area overlapping a walker behind their ground pivot.
export function woodland(world: WorldRenderer) {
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
        bounds: [-foot, -h, foot * 2, h + 34],
        pivot,
        paint: (c) =>
          c.drawImage(
            shared('trunk' + shape, foot * 2, h + 34, (g) => {
              g.translate(foot, h)
              trunk(g, h, shape)
            }),
            -foot,
            -h,
          ),
      },
      feet,
    )
    const { image } = world.place(
      {
        id: 'crown' + i,
        bounds: [-half, -h - 10, half * 2, h + 25],
        pivot,
        paint: (c) =>
          c.drawImage(
            shared('crown' + shape, half * 2, h + 25, (g) => {
              g.translate(half, h + 10)
              crown(g, h, shape)
            }),
            -half,
            -h - 10,
          ),
      },
      feet,
    )
    const texture = image.texture as Phaser.Textures.CanvasTexture
    let copy: HTMLCanvasElement | undefined
    // Crowns above the rim stand in front of the bright sky and lake. Grade
    // them down to the darkness of the ground they grow from.
    const lofty = feet.y - h < 40
    let graded = 0
    const masks = [
      { strength: 0, x: 0, y: 0 },
      { strength: 0, x: 0, y: 0 },
    ]
    return (dt: number, actors: Point[], night: number) => {
      let restore = lofty && Math.abs(night - graded) > 0.02,
        hideTrunk = false
      for (const [j, actor] of actors.entries()) {
        const mask = masks[j]
        const dx = actor.x - feet.x,
          dy = feet.y - actor.y
        const behind = dy > 0 && dy < h + 18 && Math.abs(dx) < half + 26
        if (behind && Math.abs(dx) < girth(h) + 12 && dy < h * 0.7)
          hideTrunk = true
        if (!behind && !mask.strength) continue
        restore = true
        if (behind) {
          mask.x = half + dx
          mask.y = h + 10 - dy - (j ? 13 : 26)
        }
        mask.strength +=
          ((behind ? 1 : 0) - mask.strength) * (1 - Math.exp(-dt * 17))
        if (mask.strength < 0.005) mask.strength = 0
      }
      root.image.alpha +=
        ((hideTrunk ? 0.16 : 1) - root.image.alpha) * Math.min(1, dt * 12)
      if (!restore) return
      const c = texture.context
      if (!copy) {
        copy = document.createElement('canvas')
        copy.width = c.canvas.width
        copy.height = c.canvas.height
        copy.getContext('2d')!.drawImage(c.canvas, 0, 0)
      }
      c.save()
      c.globalCompositeOperation = 'copy'
      c.drawImage(copy, 0, 0)
      if (lofty) {
        graded = night
        const top = feet.y - h - 10
        const fall = c.createLinearGradient(0, -34 - top, 0, 44 - top)
        fall.addColorStop(0, '#070b18')
        fall.addColorStop(1, '#070b1800')
        c.globalCompositeOperation = 'source-atop'
        c.globalAlpha = night * 0.6
        c.fillStyle = fall
        c.fillRect(0, 0, c.canvas.width, c.canvas.height)
      }
      c.globalCompositeOperation = 'destination-out'
      for (const [j, m] of masks.entries()) {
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
      texture.refresh()
    }
  })
  return (dt: number, player: Point, dog: Point, night: number) => {
    const actors = [player, dog]
    for (const tree of trees) tree(dt, actors, night)
  }
}
