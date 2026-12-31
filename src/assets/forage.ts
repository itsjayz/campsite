import { brush } from '../pixels'
import { finds, type CampState } from '../camp'
import type { WorldRenderer } from '../renderer'
import { projected } from '../elevation'

export function acorn(c: CanvasRenderingContext2D, x: number, y: number) {
  const { oval, dot, line } = brush(c)
  oval(x, y + 1, 6, 7, '30212a')
  oval(x, y, 5, 6, 'b35824')
  oval(x + 1, y, 4, 5, 'de8833')
  line('ffc15e', x - 2, y, x - 1, y + 4)
  oval(x, y - 4, 7, 4, '54352b')
  oval(x, y - 5, 6, 2, '936039')
  dot(x - 3, y - 6, 'dfad67', 3, 2)
  line('e1b475', x, y - 6, x + 3, y - 11)
}
export function fuel(c: CanvasRenderingContext2D, kind: number) {
  const { line, oval, poly } = brush(c)
  if (kind === 0) {
    for (let i = 0; i < 16; i++) {
      const x = 11 * Math.sin(i * 25),
        y = 5 * Math.cos(i * 7)
      poly(
        i % 3 ? 'c98549' : 'f3c278',
        x - 4,
        y + 4,
        x + 1,
        y - 8,
        x + 4,
        y + 2,
      )
      line('ffda8b', x, y + 2, x - 6, y - 4)
    }
  } else if (kind === 1) {
    for (let i = 0; i < 5; i++) {
      for (let j = 0; j < 3; j++)
        line(
          ['4c2e25', 'a76438', 'f3b661'][j],
          -16,
          9 - i * 3 - j,
          4,
          1 - i * 2 - j,
          14,
          3 - i * 3 - j,
        )
      line('e4ae67', 0, 1 - i * 2, 5, -5 - i * 2)
    }
  } else {
    for (const [x, y] of [
      [-16, 5],
      [-10, 10],
      [-13, 1],
    ]) {
      poly('442827', x - 4, y - 5, x + 23, y - 12, x + 27, y - 3, x, y + 5)
      poly('885034', x - 2, y - 5, x + 22, y - 11, x + 25, y - 6, x, y + 1)
      line('e3a064', x, y - 5, x + 22, y - 11)
      oval(x, y, 5, 5, '39242a')
      oval(x, y, 4, 4, 'df9e50')
      oval(x, y, 2, 2, '985230')
    }
  }
}
export function forage(world: WorldRenderer, state: CampState) {
  const nodes = finds.map(
    (p, i) =>
      world.place(
        {
          id: 'find' + i,
          bounds: [-38, -42, 76, 60],
          pivot: { x: 0, y: 0 },
          paint: (c) => {
            const { oval, line } = brush(c)
            oval(0, 2, 29, 8, '191f2d94')
            if (p.kind === 'berries' || p.kind === 'mushrooms') {
              const { dot } = brush(c)
              for (let j = 0; j < 28; j++) {
                const x = Math.sin(j * 3.4) * 20,
                  y = -4 - Math.cos(j * 4.4) * 6
                line('758346', 0, 1, x, y - 5)
                oval(x, y - 4, 4, 2, j % 3 ? '566739' : '91a052')
              }
              if (p.kind === 'berries') {
                for (let j = 0; j < 14; j++) {
                  const x = Math.sin(j * 4.7) * 15 + (j % 4),
                    y = -9 + Math.sin(j * 14) * 7
                  oval(x, y, 3, 3, '602637')
                  oval(x, y - 1, 2, 2, 'cf4053')
                  dot(x - 1, y - 2, 'ffc493', 2)
                }
              } else
                for (const [x, y] of [
                  [-11, -1],
                  [1, -7],
                  [12, 1],
                ]) {
                  dot(x - 2, y - 10, 'f7d398', 5, 9)
                  oval(x, y - 10, 8, 4, '763c24')
                  oval(x, y - 12, 7, 4, 'd77a37')
                  line('ffe0a0', x - 5, y - 13, x - 1, y - 15, x + 2, y - 15)
                }
            } else if (p.kind === 'wood') {
              if (i % 2) c.scale(-1, 1)
              for (let k = 0; k < 10; k++) {
                line(
                  ['3a2a2d', '60402e', '794a31', 'bd8450'][Math.floor(k / 3)],
                  -24,
                  6 - k,
                  8,
                  -1 - k,
                  26,
                  -10 - k,
                )
              }
              oval(-24, 2, 6, 6, '33282a')
              oval(-24, 1, 5, 5, 'd9a364')
              oval(-24, 1, 3, 3, '97633e')
              for (let j = 0; j < 4; j++) {
                line(
                  j === 3 ? 'cca16c' : '5a3929',
                  -6 + j,
                  -5,
                  -13 + j,
                  -16,
                  -11 + j,
                  -24,
                )
                line('ae7545', 8 + j, -7, 23 + j, 1, 31 + j, 2)
              }
              line('d09f61', -10, -17, -22, -19)
              line('9a7540', 14, -12, 25, -25, 31, -27)
              line('ddac67', 11, -10, 22, -13)
              line('c8a161', -29, -7, -2, -2, 25, 8)
            } else {
              for (const d of [-1, 1]) {
                for (let j = 0; j < 6; j++)
                  oval(
                    d * (11 + j * 3),
                    -3 - j,
                    4,
                    4,
                    j % 2 ? '936237' : 'ab803c',
                  )
                line('dcac66', d * 9, -2, d * 28, -11)
              }
              for (let j = 0; j < 7; j++)
                line('a79651', -6, 1, -24 + j * 2, -j * 2)
              acorn(c, -10, -3)
              acorn(c, 0, -11)
              acorn(c, 9, -2)
            }
          },
        },
        projected(p),
      ).image,
  )
  const outline = world.place(
    {
      id: 'footprint',
      bounds: [-201, -130, 371, 205],
      pivot: { x: 0, y: 0 },
      paint: (c) => {
        const { dot } = brush(c)
        for (const [x, y, w, h] of [
          [-90, -69, 82, 27],
          [0, 0, 31, 18],
          [-66, 14, 22, 12],
        ]) {
          for (let a = 0; a < 6.28; a += 0.115)
            dot(x + w * Math.cos(a), y + h * Math.sin(a), 'fff2bd98', 3, 2)
        }
      },
    },
    { x: 0, y: 0 },
  )
  return (p: { x: number; y: number }, available: boolean) => {
    nodes.forEach((n, i) => (n.visible = !state.gathered.has(i)))
    outline.image.visible = available
    if (available) {
      outline.moveTo(p)
      outline.image.setDepth(-1)
    }
  }
}
