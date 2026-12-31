import type { CampActions } from '../actions'
import { brush } from '../pixels'
import type { Walker } from '../walk'
import { hiker } from './walkers'

// Side view with the back shin folding down and the front boot planted.
export function working(
  c: CanvasRenderingContext2D,
  p: Walker,
  t: number,
  action: CampActions,
  packed: boolean,
  heat: number,
  throwAge = 1,
) {
  if (!action.knee) return hiker(c, p, t, packed, throwAge)
  if (p.heading.x < 0) c.scale(-1, 1)
  const { line, dot, oval, poly } = brush(c)
  const k = action.knee,
    a = action.reach
  const ink = '131929',
    light = 'e3a65d'
  const hip = -22 + 10 * k
  const shoulderX = 3 + k * 4 + a * 5,
    shoulderY = hip - 15 + a * 2
  const hx = shoulderX + 5 * k,
    hy = shoulderY - 10 + 2 * a
  const handX = 7 + 10 * k + 12 * a,
    handY = hip + 1 - 6 * k + 6 * a
  oval(0, 0, 15 + 7 * k, 4, '12152bb0')
  // Boots, knees and the shadow between the two legs
  const heel = -5 - k * 12,
    boot = 6 + 10 * k
  poly(ink, -7, hip - 2, 3, hip + 2, 3, -3, heel, 0, heel, -5, -7, -8)
  poly('2b3145', -6, hip, -2, hip, -1, -5, heel, -2, -8, -7)
  oval(heel, -3, 5, 3, '43282b')
  line('af7649', heel - 4, -3, heel + 2, -1)
  const kneeY = -12 - 2 * k
  poly(
    ink,
    0,
    hip,
    boot,
    kneeY - 3,
    boot + 4,
    kneeY + 1,
    boot + 3,
    -2,
    boot - 3,
    -2,
    boot - 5,
    kneeY + 5,
    2,
    hip + 6,
  )
  line('596073', 2, hip, boot - 1, kneeY - 1, boot + 2, -4)
  oval(boot + 2, -2, 6, 3, '482e2c')
  line('c38950', boot - 2, 0, boot + 7, -1)
  // Padded jacket and bent far sleeve
  poly(
    ink,
    -9,
    hip + 2,
    shoulderX - 10,
    shoulderY - 3,
    shoulderX + 7,
    shoulderY - 4,
    shoulderX + 9,
    shoulderY + 3,
    handX + 1,
    handY - 3,
    handX - 2,
    handY,
    8,
    hip + 2,
  )
  poly(
    '255b71',
    -8,
    hip,
    shoulderX - 9,
    shoulderY - 3,
    shoulderX + 3,
    shoulderY - 2,
    6,
    hip + 1,
  )
  for (let j = 0; j < 3; j++)
    line(
      '162f43',
      -7 + ((shoulderX - 1) * j) / 3,
      hip - 4 * j,
      3 + j * 3,
      hip + 1 - 4 * j,
    )
  line(
    '548896',
    -8,
    hip - 2,
    shoulderX - 9,
    shoulderY - 3,
    shoulderX - 2,
    shoulderY - 5,
  )
  if (packed) {
    oval(-6, hip - 8, 8, 10, '653c2d')
    dot(-13, hip - 17, 'ab6a43', 14, 5)
  }
  // Scarf, shadowed face and the stripe on the knit cap
  oval(hx, hy, 8, 9, ink)
  oval(hx + 4, hy + 1, 4, 6, '733e30')
  dot(hx + 7, hy + 2, heat ? 'ffb669' : 'cc9262', 3, 3)
  oval(hx - 4, hy + 7, 10, 4, '723236')
  line('d8a063', hx - 13, hy + 6, hx - 5, hy + 9, hx + 5, hy + 8)
  oval(hx - 1, hy - 6, 8, 8, '212840')
  line('697d92', hx - 8, hy - 9, hx - 4, hy - 13, hx + 2, hy - 13)
  poly(
    '414965',
    hx - 10,
    hy - 6,
    hx + 9,
    hy - 3,
    hx + 8,
    hy + 1,
    hx - 10,
    hy - 2,
  )
  line('dbbd8a', hx - 9, hy - 4, hx + 9, hy - 1)
  // Carry the selected material through the approach to the pit.
  const item = action.material
  if ((item === 0 || action.gesture === 'match') && a > 0.12) {
    const x = handX + 8,
      y = handY - 3
    line('efca7b', handX, handY, x, y)
    if (a > 0.42) {
      for (let i = 4; i > 0; i--) oval(x, y - 2, i * 3, i * 3, 'ff962025')
      poly('ff9626', x - 3, y, x + Math.sin(t * 18) * 2, y - 9, x + 3, y)
      dot(x - 1, y - 5, 'fff5ab', 3, 5)
    }
  } else if (item > 0 && !action.struck) {
    if (item === 1) {
      for (let i = 0; i < 4; i++)
        line(
          i % 2 ? 'b67947' : 'ffd68c',
          handX - 4,
          handY - i,
          handX + 14,
          handY - 6 + i * 2,
        )
    } else {
      poly(
        '613927',
        handX - 6,
        handY - 2,
        handX + 14,
        handY - 8,
        handX + 15,
        handY - 1,
        handX - 5,
        handY + 4,
      )
      line('c9894d', handX - 5, handY - 2, handX + 14, handY - 8)
      oval(handX + 14, handY - 5, 4, 4, 'e29e5e')
      oval(handX + 14, handY - 5, 2, 2, '925434')
    }
  }
  const elbow = shoulderX + 2 + 5 * a
  const v = handY + 1
  poly(
    ink,
    shoulderX - 5,
    shoulderY - 1,
    shoulderX + 2,
    shoulderY,
    elbow + 2,
    v - 4,
    handX,
    handY - 4,
    handX + 1,
    handY + 2,
    elbow - 3,
    v + 3,
  )
  poly(
    '326783',
    shoulderX - 4,
    shoulderY,
    shoulderX,
    shoulderY + 1,
    elbow,
    v - 2,
    handX - 2,
    handY - 3,
    handX - 1,
    handY,
    elbow - 2,
    v + 1,
  )
  line(
    heat || item === 0 ? light : '6591a2',
    shoulderX,
    shoulderY,
    elbow + 2,
    v - 4,
    handX,
    handY - 4,
  )
  oval(handX, handY, 3, 3, heat ? 'edaa67' : 'b67951')
  if (heat || item === 0)
    line('ffca7b', hx + 8, hy - 3, hx + 9, hy + 2, hx + 6, hy + 6)
}
