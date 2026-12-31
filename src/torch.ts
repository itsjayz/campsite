import { groundScale, type Point } from './world.ts'

// A hand torch. It swings toward the way the camper faces and nowhere else.
export class Torch {
  on = false
  angle = -Math.PI / 2
  toggle() {
    this.on = !this.on
  }
  // Canvas-only beam on machines without WebGL2. Use the same projected
  // ground ellipse and heading as the GPU lamp.
  paint(c: CanvasRenderingContext2D, hand: Point, night: number) {
    const a = Math.atan2(Math.sin(this.angle) / 0.68, Math.cos(this.angle))
    c.save()
    c.translate(hand.x, hand.y)
    c.scale(1, 0.68)
    c.rotate(a)
    const g = c.createRadialGradient(0, 0, 0, 0, 0, 460)
    g.addColorStop(0, '#fff1d5ba')
    g.addColorStop(0.37, '#ffeac287')
    g.addColorStop(1, '#ffe4ac00')
    c.fillStyle = g
    c.globalCompositeOperation = 'lighter'
    c.globalAlpha = 0.049 + 0.062 * night
    for (let i = 1; i <= 6; i++) {
      c.beginPath()
      c.moveTo(0, 0)
      c.arc(0, 0, 460, -i / 12, i / 12)
      c.fill()
    }
    c.restore()
  }
  update(dt: number, heading: Point) {
    const goal = Math.atan2(heading.y * groundScale, heading.x)
    const turn = Math.atan2(
      Math.sin(goal - this.angle),
      Math.cos(goal - this.angle),
    )
    this.angle += turn * (1 - Math.exp(-dt * 11))
  }
}
