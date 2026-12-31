import { brush } from '../pixels'
import type { Walk } from '../walk'
import type { WorldRenderer } from '../renderer'
import { projected } from '../elevation'

const { sin, cos, round, abs } = Math
// A striped woodland cat patrols the clearing, listening between crossings.
export function wildlife(world: WorldRenderer, w: Walk) {
  let height = 0,
    dir = 1,
    pace = 0,
    phase = 0
  const ball = world.place(
    {
      id: 'fetch-ball',
      bounds: [-11, -75, 22, 81],
      pivot: { x: 0, y: 0 },
      animate(c) {
        const { oval, dot } = brush(c)
        oval(0, 0, 6, 2, '19182670')
        oval(0, -height, 5, 5, '80293a')
        oval(0, -height - 1, 4, 4, 'f65c39')
        dot(-3, -height - 3, 'ffe394', 4, 2)
      },
    },
    w.player,
  )
  const cat = world.place(
    {
      id: 'wildcat',
      bounds: [-44, -40, 88, 50],
      pivot: { x: 0, y: 0 },
      animate(c, t) {
        const { oval, line, dot, poly } = brush(c)
        c.scale(dir, 1)
        const ink = '352832',
          fur = 'ac815a',
          shade = '705040',
          chest = 'f2ce92'
        oval(-4, 1, 22, 4, '18132685')
        const step = sin(phase * 0.16) * pace
        for (let j = 0; j < 24; j++) {
          const x = -10 - j,
            y = -11 + sin(j * 0.17 + t * 1.8) * 3 - j * j * 0.023
          oval(x, y, 3, 3, ink)
          oval(x, y - 1, 2, 2, j > 20 || j % 7 < 3 ? shade : fur)
        }
        for (const d of [-1, 1])
          for (const z of [-1, 1]) {
            const x = d * 8 + z * 2,
              ankle = x + round(5 * step * z * d)
            for (let i = -2; i <= 2; i++)
              line(z === 1 ? fur : shade, x + i, -10, ankle + i, -2)
            dot(ankle - 1, -3, chest, 5, 3)
          }
        c.translate(0, -round(abs(step) * 2))
        oval(0, -12, 15, 7, ink)
        oval(0, -13, 14, 6, fur)
        oval(4, -10, 8, 3, chest)
        for (let i = -10; i < 9; i += 5)
          poly(shade, i, -18, i + 4, -18, i + 2, -12)
        const x = 11 + round(sin(t * 1.2) * 2)
        for (const d of [-1, 1]) {
          poly(ink, x + d * 7, -20, x + d * 8, -30, x + d, -23)
          poly('be8269', x + d * 6, -21, x + d * 7, -27, x + d * 3, -23)
        }
        oval(x, -19, 9, 7, ink)
        oval(x, -20, 8, 6, fur)
        oval(x + 2, -16, 5, 3, chest)
        for (const d of [-1, 1]) {
          dot(x + d * 4, -20, '352331', 3, 2)
          if (sin(t * 2) < 0.98) dot(x + d * 4, -20, 'fce987', 2)
          line('edd4a9', x + 2 + d * 3, -16, x + 2 + d * 10, -17)
          line(shade, x + d * 4, -25, x + d * 2, -22)
        }
        dot(x + 1, -17, ink, 3, 2)
      },
    },
    w.player,
  )
  cat.image.visible = ball.image.visible = false
  return (t: number, active: boolean) => {
    const b = w.ball
    ball.image.visible = active && !!b
    if (b) {
      height = b.height
      ball.moveTo(projected(b))
    }
    cat.image.visible = active && abs(w.player.y - 1240) < 420
    if (!cat.image.visible) return
    const u = (t % 18) / 9
    dir = u < 1 ? 1 : -1
    const v = Math.min(1, (u % 1) * 1.43)
    pace = Math.min(1, sin(v * Math.PI) * 3)
    phase = 203 * (0.5 - 0.5 * cos(v * Math.PI))
    const x = dir > 0 ? 310 + phase : 513 - phase
    cat.moveTo(projected({ x, y: 1242 - (x - 310) * 0.075 + sin(x / 29) * 5 }))
  }
}
