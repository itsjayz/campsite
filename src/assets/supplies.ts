import { brush, random } from '../pixels'

export function table(c: CanvasRenderingContext2D) {
  const { line, oval, dot, poly } = brush(c)
  const ink = '271f27'
  for (const x of [7, 39]) {
    line(ink, x, 33, x + 12, 50, x + 13, 50, x + 1, 33)
    line(ink, x + 1, 44, x + 12, 29, x + 13, 29, x + 2, 44)
    line('d6995d', x, 33, x + 11, 48)
  }
  poly(ink, 3, 31, 41, 24, 57, 32, 57, 35, 18, 43, 3, 35)
  for (let i = 0; i < 4; i++) {
    const x = 3 + i * 4,
      y = 31 + i * 2
    poly(
      i % 2 ? '915639' : 'a2643a',
      x,
      y,
      x + 38,
      y - 7,
      x + 42,
      y - 5,
      x + 4,
      y + 2,
    )
    line('d49860', x, y, x + 38, y - 7)
  }
  line('f4bd79', 4, 33, 18, 40, 55, 33)
  // Vacuum flask and cup
  oval(21, 32, 7, 2, '4b3230')
  dot(15, 15, '22232b', 8, 17)
  oval(19, 30, 4, 2, '343a40')
  dot(16, 15, '50646a', 5, 15)
  dot(16, 17, 'f0b572', 1, 13)
  dot(20, 17, '9b8672', 1, 13)
  dot(16, 12, ink, 6, 5)
  dot(17, 12, 'ad967a', 4, 4)
  line('f7d698', 15, 17, 21, 17)
  oval(35, 32, 6, 2, '53362a')
  line('fce0b3', 38, 26, 41, 26, 41, 30, 38, 30)
  dot(30, 25, '827368', 9, 7)
  dot(31, 26, 'd9bc8a', 5, 6)
  oval(34, 25, 5, 2, 'e8c494')
  oval(34, 25, 4, 1, '49322e')
}

export function firewood(c: CanvasRenderingContext2D) {
  const { line, oval, dot, poly } = brush(c),
    r = random(61)
  for (let i = 0; i < 80; i++) {
    const x = 7 + r(36),
      y = 27 + r(9) - x * 0.28
    line('1d172533', x, y, x + 14, y + 6)
  }
  for (const [x, y, l] of [
    [8, 22, 26],
    [14, 27, 24],
    [21, 31, 26],
    [12, 17, 24],
    [18, 21, 25],
    [16, 13, 21],
  ]) {
    poly(
      '332028',
      x - 4,
      y - 3,
      x + l - 4,
      y - 14,
      x + l + 3,
      y - 10,
      x + l + 4,
      y - 6,
      x + 4,
      y + 4,
    )
    for (let j = 0; j < 10; j++) {
      const u = x + r(5) - 3,
        v = y + r(5) - 4
      line(j % 3 ? '59352a' : '815039', u, v, u + l * r(1), v - 8)
    }
    oval(x, y, 5, 5, '352127')
    oval(x - 1, y, 4, 4, '9e6038')
    oval(x - 1, y, 2, 3, '754129')
    line('c88a4c', x - 5, y, x - 4, y - 3, x, y - 4, x + 2, y - 3)
    dot(x, y, '432b25')
  }
}
