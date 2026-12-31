import { capture } from './capture'
import { projected } from './elevation'
import { sky } from './art'
import { fireworks } from './fireworks'
import { brush, random } from './pixels'
import { bounds } from './trail'
import type { Evening } from './clock'
import type { WorldRenderer } from './renderer'
import type { Walk } from './walk'
import type { CampState } from './camp'
import type { Lamp } from './post'

const top = { ...bounds, height: 228 }
function twilight(c: CanvasRenderingContext2D) {
  const r = random(706)
  const { dot } = brush(c)
  const colors = [
    '222e52',
    '29385f',
    '344468',
    '445075',
    '5c5e85',
    '776d90',
    '927692',
    'b78692',
    'd79187',
    'f3ad85',
    'ffc38b',
    'ffda9d',
  ]
  for (let y = 0; y < 228; y++) {
    const band = Math.floor(y / 19)
    dot(0, y, colors[band], top.width)
    if (band && y % 19 < 6)
      for (let x = 0; x < top.width; x += 5)
        if (r(6) > y % 19) dot(x, y, colors[band - 1], 5)
  }
  for (let i = 0; i < 90; i++) {
    const x = r(top.width),
      y = 80 + r(115)
    for (let k = 0; k < 32; k++) {
      const dx = r(151)
      dot(
        x + dx,
        y + Math.sin(dx / 59) * 6 + r(8),
        k % 3 ? '65486a12' : 'ffd8a41c',
        r(48),
        1 + r(3),
      )
    }
  }
  c.globalCompositeOperation = 'destination-out'
  const x = 498 - top.x,
    y = -207 - top.y
  const halo = c.createRadialGradient(x, y, 14, x, y, 48)
  halo.addColorStop(0, '#00000080')
  halo.addColorStop(1, '#00000000')
  c.fillStyle = halo
  c.fillRect(x - 50, y - 50, 100, 100)
  c.globalCompositeOperation = 'source-over'
}
export function horizon(world: WorldRenderer, time: Evening) {
  let seed!: ReturnType<typeof random>
  const atlas = document.createElement('canvas')
  atlas.width = top.width
  atlas.height = top.height
  const field = atlas.getContext('2d', { willReadFrequently: true })!
  field.translate(-top.x, -top.y)
  const backdrop = world.layer(
    'sky',
    -9,
    (c) => {
      c.translate(-top.x, -top.y)
      seed = sky(c, top.x, top.width, field)
    },
    false,
    top,
  )
  world.recede(backdrop)
  const sunset = world.recede(world.layer('dusk', -8, twilight, false, top))
  // Capture-only early sun over the same ridge and reflection.
  const dawn = capture
    ? world.recede(
        world.layer(
          'morning',
          -7.5,
          (c) => {
            const { dot, oval } = brush(c)
            const r = random(507)
            const colors = [
              '486697',
              '5377a4',
              '628bb6',
              '7199bc',
              '8baec6',
              'a5bcca',
              'c4c7c7',
              'e2cec2',
              'f7d7b5',
              'ffe1af',
            ]
            for (let y = 0; y < top.height; y++) {
              const band = Math.floor(y / 23)
              dot(0, y, colors[band], top.width)
              if (band && y % 23 < 7)
                for (let x = 0; x < top.width; x += 5)
                  if (r(7) > y % 23) dot(x, y, colors[band - 1], 5)
            }
            for (let i = 0; i < 58; i++) {
              const x = r(top.width),
                y = 55 + r(135)
              for (let k = 0; k < 35; k++) {
                const u = r(105)
                dot(
                  x + u,
                  y + 3 * Math.sin(u / 50) + r(6),
                  'fff2d524',
                  8 + r(41),
                  1 + r(3),
                )
              }
            }
            for (let i = 100; i > 14; i -= 4)
              oval(498 - top.x, 133, i, i, 'ffdb910c')
            oval(498 - top.x, 133, 15, 15, 'fff9d1')
          },
          false,
          top,
        ),
      )
    : undefined
  const r = random(413)
  const stars = Array.from({ length: 215 }, () => ({
    x: r(top.width),
    y: r(176),
    speed: 0.4 + r(1.5),
  }))
  world.viewLayer(
    'celebration',
    -7,
    (c, t) => {
      const { seconds, night } = time.sky
      const left = -c.getTransform().e,
        right = left + c.canvas.width
      c.save()
      c.translate(top.x, top.y)
      const { dot } = brush(c)
      const spin = (t * 0.58) % top.width
      // Cross-fade neighbouring pixel columns for smooth subpixel drift.
      for (let i = 0; i <= 1; i++) {
        const x = Math.floor(spin) + i
        c.globalAlpha = night * (i ? spin % 1 : 1 - (spin % 1))
        c.drawImage(atlas, x, 0)
        c.drawImage(atlas, x - top.width, 0)
      }
      for (const star of stars) {
        c.globalAlpha =
          night * (0.44 + 0.36 * Math.sin(star.x + star.speed * t))
        dot((star.x + spin) % top.width, star.y, 'fff7da', 2, 2)
      }
      c.globalAlpha = 1
      // Mask the disc and its inner halo from passing stars.
      c.globalCompositeOperation = 'destination-out'
      brush(c).oval(498 - top.x, -207 - top.y, 17, 17, '000000')
      c.globalCompositeOperation = 'source-over'
      c.translate(-top.x, -top.y)
      fireworks(c, seconds, left, right)
      c.restore()
    },
    () => {
      const { night } = time.sky
      sunset.setAlpha((1 - night) * 0.94)
      dawn?.setVisible(time.morning)
      return true
    },
    top,
  )
  return seed
}

// Grade only the visible area. Cut the lantern, fire and canvas door out of
// the cool moon shadows so the painted light and moving silhouettes survive.
export function illumination(
  clock: Evening,
  walk: Walk,
  state: CampState,
  far: { x: number; y: number },
  graded: () => boolean,
) {
  return (c: CanvasRenderingContext2D) => {
    const { night } = clock.sky
    const { e, f } = c.getTransform()
    const w = c.canvas.width,
      h = c.canvas.height
    // The final pass grades the night itself when it is available.
    if (!graded()) {
      const cast = c.createLinearGradient(0, -196, 0, 53)
      cast.addColorStop(0, '#080d2700')
      cast.addColorStop(0.5, '#080e261a')
      cast.addColorStop(0.83, '#09133342')
      cast.addColorStop(1, '#0714368a')
      c.globalAlpha = night * (walk.seated ? 1 : 0.89)
      c.fillStyle = cast
      c.fillRect(-e, -f, w, h)
    }
    if (clock.morning) {
      const light = c.createLinearGradient(0, -207, 0, 164)
      light.addColorStop(0, '#ffd6a500')
      light.addColorStop(0.26, '#ffbd8668')
      light.addColorStop(0.5, '#ffdfa648')
      light.addColorStop(1, '#ffd8861b')
      c.fillStyle = light
      c.globalAlpha = 1
      c.fillRect(-e, -f, w, h)
    } else if (night < 1) {
      const sunset = c.createLinearGradient(0, -212, 0, 80)
      sunset.addColorStop(0, '#ffc37c00')
      sunset.addColorStop(0.25, '#ec8b734a')
      sunset.addColorStop(0.62, '#ba6c6733')
      sunset.addColorStop(1, '#ff974710')
      c.fillStyle = sunset
      c.globalAlpha = 1 - night
      c.fillRect(-e, -f, w, h)
    }
    c.globalAlpha = 1
    c.globalCompositeOperation = 'destination-out'
    function light(x: number, y: number, r: number, strength: number) {
      c.save()
      c.translate(x, y)
      c.scale(1, 0.72)
      const g = c.createRadialGradient(0, 0, r * 0.21, 0, 0, r)
      g.addColorStop(0, 'black')
      g.addColorStop(0.49, '#000000ac')
      g.addColorStop(1, '#00000000')
      c.globalAlpha = strength
      c.fillStyle = g
      c.fillRect(-r, -r, r * 2, r * 2)
      c.restore()
    }
    light(498 + far.x, -20 + far.y, 108, 0.89)
    if (!walk.seated) {
      for (const actor of [walk.player, walk.dog]) {
        const p = projected(actor)
        light(p.x, p.y - 23, 56, 0.45)
      }
    }
    if (walk.site) {
      const { x, y } = walk.site
      if (state.setup >= 2) light(x - 71, y - 83, 74, 0.95)
      if (state.setup === 4) light(x + 113, y - 62, 75, 1)
      if (state.fire)
        light(x, y - 9, [0, 61, 102, 184][state.fire] * state.blaze, 1)
    }
  }
}

// Every steady source at camp and in the camper's hands, for the light map.
export function lamplight(
  walk: Walk,
  state: CampState,
  torch: { on: boolean; angle: number },
  hand: { x: number; y: number },
  time: number,
): Lamp[] {
  const lamps: Lamp[] = []
  // Eyes adjust: the ground near the camper never goes fully black.
  const p = projected(walk.player)
  lamps.push({ x: p.x, y: p.y - 12, r: 120, color: '7f93bd', a: 0.2 })
  if (torch.on) {
    const { x, y } = hand,
      { angle } = torch
    lamps.push({ x, y, r: 460, color: 'fff0cf', a: 1, angle, spread: 0.5 })
    lamps.push({
      x: x + Math.cos(angle) * 170,
      y: y + Math.sin(angle) * 150,
      r: 125,
      color: 'ffeac2',
      a: 0.55,
    })
    lamps.push({ x, y, r: 46, color: 'ffe7bd', a: 0.32 })
  }
  if (walk.site) {
    const { x, y } = projected(walk.site)
    if (state.setup >= 2)
      lamps.push({ x: x - 66, y: y - 34, r: 118, color: 'ffa95c', a: 0.62 })
    if (state.setup === 4)
      lamps.push({ x: x + 83, y: y - 40, r: 150, color: 'ffc878', a: 0.72 })
    const flicker =
      0.9 +
      0.06 * Math.sin(time * 11) +
      0.05 * Math.sin(time * 17.3 + 1.2) +
      0.03 * Math.sin(time * 29)
    if (state.fire) {
      const size = [0, 95, 165, 330][state.fire] * (0.5 + 0.5 * state.blaze)
      const a = [0, 0.6, 0.8, 1][state.fire] * state.blaze * flicker
      lamps.push({ x, y: y - 10, r: size, color: 'ff9a48', a })
      lamps.push({ x, y: y - 12, r: size * 0.4, color: 'ffd08a', a: a * 0.6 })
    }
  }
  return lamps
}
