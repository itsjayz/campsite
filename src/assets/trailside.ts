import { brush, random } from '../pixels'
export function boulder(
  c: CanvasRenderingContext2D,
  w: number,
  h: number,
  index: number,
) {
  const { poly, line, oval } = brush(c),
    r = random(23 + index)
  oval(-4, 2, w + 5, h * 0.63, '26263096')
  poly(
    '2a2b38',
    -w,
    0,
    -w * 0.7,
    -h,
    -2,
    -h * 1.6,
    w * 0.82,
    -h,
    w,
    h * 0.2,
    0,
    h * 0.6,
  )
  poly('505059', -w, 0, -w * 0.7, -h, 0, -h * 1.5, w * 0.76, -h, 2, -h * 0.4)
  poly('71635c', 2, -h * 0.4, w * 0.76, -h, w, 0, 0, h * 0.5)
  for (let j = 0; j < w; j++) {
    const x = r(w) - w * 0.35,
      y = -h * r()
    line('20263953', x, y, x - r(6), y + 4)
  }
  line('af9671', -w * 0.6, -h, 0, -h * 1.55, w * 0.74, -h)
}
export function post(c: CanvasRenderingContext2D) {
  const { dot, line, oval } = brush(c)
  oval(-3, 0, 9, 2, '322e37a8')
  dot(-3, -38, '35282c', 6, 39)
  dot(0, -38, '936545', 3, 38)
  dot(-3, -34, 'ebe1b5', 6, 4)
  dot(-3, -30, 'b74b33', 6, 5)
  line('e4ad71', -3, -38, 2, -38, 2, -33)
  dot(-2, -37, '463437', 3, 2)
}
export function motorcycle(c: CanvasRenderingContext2D) {
  const { oval, dot, line, poly } = brush(c)
  const ink = '171823',
    chrome = 'ac9c85',
    steel = '575665'
  oval(0, 2, 54, 9, '1d1c26aa')
  for (const x of [-33, 31]) {
    oval(x, -12, 16, 15, ink)
    oval(x, -12, 12, 11, steel)
    oval(x, -12, 10, 10, '282633')
    for (let i = 0; i < 10; i++)
      line(
        '71666a',
        x,
        -12,
        x + 10 * Math.cos(0.628 * i),
        -12 + 10 * Math.sin(0.628 * i),
      )
    oval(x, -12, 4, 4, chrome)
    line(
      '858087',
      x - 15,
      -17,
      x - 10,
      -24,
      x + 1,
      -28,
      x + 10,
      -25,
      x + 14,
      -19,
    )
  }
  poly(ink, -38, -16, -25, -34, 17, -35, 35, -19, 14, -8, -10, -8)
  line(steel, -33, -12, -5, -7, 16, -31, -21, -31, -33, -12)
  for (let j = 0; j < 5; j++) line(j % 2 ? chrome : steel, -34, -35, -30, -12)
  line(ink, -33, -38, -23, -49, -11, -49)
  line(chrome, -32, -39, -23, -47, -13, -47)
  line(ink, -23, -47, -26, -56)
  oval(-27, -56, 4, 3, ink)
  dot(-29, -58, chrome, 5)
  oval(-34, -35, 8, 8, ink)
  oval(-38, -35, 5, 6, 'a27f62')
  oval(-39, -36, 3, 4, 'eed4a0')
  oval(-13, -33, 15, 9, ink)
  oval(-13, -34, 13, 7, '682e2a')
  line('c97749', -24, -36, -18, -40, -9, -40, -2, -36)
  line('e8b864', -22, -33, -7, -33)
  dot(-17, -36, 'e9bd81', 7, 2)
  oval(15, -33, 19, 6, ink)
  line('925a42', 0, -35, 10, -36, 26, -38, 32, -36)
  for (let i = 0; i < 5; i++)
    dot(-17, -26 + i * 2, i % 2 ? steel : chrome, 15, 1)
  oval(-4, -13, 10, 8, steel)
  oval(-6, -13, 6, 6, chrome)
  oval(-6, -13, 4, 4, '6d6665')
  line(ink, -3, -9, -10, 4, -16, 4)
  dot(4, -11, chrome, 42, 6)
  dot(6, -9, steel, 40, 3)
  dot(8, -11, 'e3c89c', 33)
  dot(42, -29, '9b4435', 6, 4)
  poly('47302c', 16, -30, 37, -32, 36, -15, 20, -14)
  line('b27a4e', 17, -28, 35, -30, 35, -24, 19, -22)
  for (const x of [22, 30]) {
    dot(x, -30, ink, 3, 13)
    dot(x, -23, 'dbaa62', 3, 2)
  }
}
