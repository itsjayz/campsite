import { random, brush } from '../pixels'

// Integrate drifting pockets of smoke through a small volume over the pit.
// Sample the density gradient towards the moon for the cool rim and use
// a warm, rapidly decaying light at the source.
const width = 128,
  height = 108,
  layers = 7
const density = new Float32Array(width * height * layers)
const rng = random(794)
const eddies = Array.from({ length: 97 }, (_, i) => ({
  birth: i * 0.007,
  phase: rng(6.28),
  speed: 37 + rng(21),
  size: 4 + rng(10),
  z: rng(4) - 2,
  spread: rng(2) - 1,
}))
export function smoke(c: CanvasRenderingContext2D, age: number) {
  if (age < 0 || age > 2.55) return
  density.fill(0)
  const { dot } = brush(c)
  const { floor, sin, cos, max, min } = Math
  for (const cloud of eddies) {
    const t = age - cloud.birth
    if (t < 0 || t > 1.87) continue
    const r = 3 + cloud.size * t
    const lift = t * cloud.speed
    const angle = cloud.phase + 3 * t
    const x =
      47 +
      13 * t +
      8 * t * t +
      sin(t * 4) * 6 +
      (cloud.spread * 0.76 + sin(angle) * 0.53) * r
    const y = 101 - lift + r * cos(angle) * 0.32
    const z = 3 + cloud.z + sin(angle) * 0.85
    const strength = 0.185 * (1 - t / 1.87) ** 1.55
    const inv = 1 / (r * r)
    for (let j = max(0, floor(y - r)); j <= min(height - 1, y + r); j++) {
      for (let i = max(0, floor(x - r)); i <= min(width - 1, x + r); i++) {
        const q = 1 - ((i - x) ** 2 + (j - y) ** 2) * inv
        if (q <= 0) continue
        for (let k = max(0, floor(z - 1)); k <= min(layers - 1, z + 1.6); k++) {
          const d = q - (k - z) ** 2 * 0.42
          if (d > 0) density[(j * width + i) * layers + k] += strength * d * d
        }
      }
    }
  }
  for (let j = 1; j < height; j++) {
    for (let i = 1; i < width - 1; i++) {
      let a = 0,
        value = 0
      for (let k = 0; k < layers; k++) {
        const idx = (j * width + i) * layers + k
        const d = density[idx]
        if (!d) continue
        const edge = d - density[idx - (width - 1) * layers]
        const opacity = (1 - a) * min(0.84, d)
        value += opacity * min(1, max(0, 0.55 + edge * 6 - 0.45 * d))
        a += opacity
      }
      if (a < 0.018) continue
      const shades =
        j > 89
          ? ['63473f', '996e53', 'cb986c', 'f3bd7b']
          : ['444554', '6e7183', '9b9caa', 'c6cad2']
      c.globalAlpha = min(0.84, a * 1.17)
      dot(273 + i, 125 + j, shades[min(3, floor((value / a) * 4))])
    }
  }
  c.globalAlpha = 1
}
