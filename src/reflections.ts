import { gleams, glows, halo, type Gleam } from './fireworks'
import type { WorldRenderer } from './renderer'
import type { Evening } from './clock'

// Bursts lie on the lake as broken columns of their own colour. The near hill
// is drawn over this, so the light stops at the shore.
export function reflections(
  world: WorldRenderer,
  clock: Evening,
  nearby: () => Gleam[],
) {
  const surface = -46
  let lit: Gleam[] = []
  world.viewLayer(
    'gleams',
    -5.4,
    (c, t) => {
      const left = -c.getTransform().e,
        right = left + c.canvas.width
      c.globalCompositeOperation = 'lighter'
      for (const g of lit) {
        const wide = g.radius * 1.7
        if (g.a < 0.02 || g.x + wide < left || g.x - wide > right) continue
        halo(c, g.x, surface + 32, wide, glows[g.style], 0.6 * g.a, 0.5)
        c.fillStyle = '#' + glows[g.style]
        for (let i = 0; i < 26; i++) {
          // Ripples cut the column into short strokes that slide and blink.
          const y = surface + 2 + i * 3.2
          const wave = Math.sin(i * 2.7 + t * 3.1 + g.x)
          const w = g.radius * (0.16 + 0.021 * i) * (0.55 + 0.45 * wave)
          if (w < 2) continue
          c.globalAlpha = Math.min(1, 1.1 * g.a * (1 - i / 32) * (0.6 + 0.4 * wave))
          c.fillRect(
            Math.round(g.x + 5 * Math.sin(i * 1.9 + t * 1.7) - w / 2),
            Math.round(y),
            Math.round(w),
            i > 12 ? 2 : 1,
          )
        }
      }
      c.globalAlpha = 1
      c.globalCompositeOperation = 'source-over'
    },
    () => {
      const { seconds, last } = clock.sky
      lit = [...gleams(seconds, last), ...nearby()]
      return lit.length > 0
    },
    { y: surface, height: 150 },
  )
}
