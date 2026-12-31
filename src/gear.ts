import { smoke } from './assets/smoke'
import { groundScale } from './world'
import type { CampState } from './camp'
import { brush, random } from './pixels'

export function shadows(c: CanvasRenderingContext2D) {
  const { dot, oval, line } = brush(c)
  // Light falls off behind the chair, bag and sleeping dog.
  const r = random(854)
  for (let i = 0; i < 400; i++) {
    const dist = r(1) ** 1.6
    const spread = (r() - 0.5) * (20 + dist * 13)
    dot(257 - dist * 93, 238 + dist * 21 + spread, '1716274b', r(19), r(4))
    dot(
      377 + dist * 71,
      249 + dist * 34 + spread * 0.76,
      '211a2a46',
      r(17),
      r(4),
    )
  }
  for (let i = 0; i < 100; i++) {
    const x = 362 + r(46),
      y = 177 + r(11)
    line('281b2e38', x, y, x + r(21), y - 10)
    line('221a2630', 433 + r(4), 190 + r(3), 462 + r(18), 182 + r(5))
  }
  for (let i = 0; i < 360; i++) {
    const a = r(6.28),
      d = 23 + r(35),
      x = 320 + d * Math.cos(a),
      y = 232 + d * Math.sin(a) * 0.61
    dot(x, y, i % 2 ? '45262573' : 'fff0b85b', 1 + r(3), 1 + r(1))
  }
  oval(260, 239, 23, 6, '30212b')
  oval(383, 251, 27, 7, '382634')
}
export function pack(c: CanvasRenderingContext2D) {
  const { oval, dot, line, poly } = brush(c)
  const ink = '191c2b'
  // Rucksack and bedroll
  oval(236, 238, 18, 4, ink)
  oval(235, 228, 10, 11, '482b2c')
  dot(227, 219, '995036', 16, 15)
  dot(227, 222, '653331', 6, 14)
  dot(235, 228, 'cc7840', 9, 6)
  poly('66362a', 225, 228, 230, 225, 240, 226, 239, 236, 227, 236)
  line('cd8648', 230, 226, 239, 226, 238, 229, 230, 229)
  dot(233, 229, '3b2326', 2, 5)
  dot(233, 230, 'edb86d', 2)
  line('f4ab56', 242, 221, 244, 229, 243, 234)
  line('332232', 225, 225, 220, 234, 224, 236, 227, 233)
  dot(224, 216, '48615b', 20, 6)
  line('83827a', 224, 216, 241, 216)
  oval(243, 219, 3, 3, '93a484')
  oval(243, 219, 1, 1, '405457')
  for (const x of [229, 239]) {
    dot(x, 216, '382433', 2, 9)
    dot(x, 223, 'ffbd6a', 2, 2)
  }
}
export function lantern(c: CanvasRenderingContext2D) {
  const { oval, line, dot } = brush(c)
  const ink = '191c2b'
  // Lantern hung from a crooked stake
  line(ink, 411, 216, 410, 170, 408, 168, 405, 168, 403, 171, 403, 175)
  line('bf7651', 409, 214, 409, 172)
  oval(411, 216, 7, 2, '2c2531')
  for (let i = 9; i > 0; i--) {
    oval(403, 182, i * 3, i * 3, 'ff982011')
    oval(405, 213, i * 3, i, 'ff95200e')
  }
  dot(410, 170, '40302b', 2, 45)
  line('392c2c', 411, 170, 407, 166, 400, 167, 397, 171, 402, 173)
  oval(402, 176, 6, 2, '433433')
  oval(402, 174, 3, 2, '51433e')
  dot(397, 177, '5f4942', 11, 11)
  dot(398, 178, 'ffe7a1', 9, 8)
  dot(399, 178, 'fffde5', 6, 8)
  dot(403, 178, 'c6864c', 1, 8)
  oval(402, 188, 6, 2, '392629')
  line('c58b56', 397, 187, 404, 188, 407, 187)
  for (let i = 0; i < 6; i++) oval(402, 182, 6 + i * 2, 7 + i * 2, 'fff4c814')
}
export function chair(c: CanvasRenderingContext2D) {
  const { line, poly } = brush(c)
  const ink = '191c2b'
  // Folding chair
  for (const x of [254, 268]) {
    line(ink, x, 237, x + 17, 216, x + 16, 216, x - 1, 237)
    line(ink, x + 18, 237, x - 6, 195, x - 7, 195, x + 17, 237)
    line('c59264', x + 17, 236, x + 6, 218)
  }
  poly('1c2732', 244, 196, 264, 194, 285, 218, 255, 222)
  line('9e8f70', 244, 196, 253, 219, 282, 218)
}

export function glow(c: CanvasRenderingContext2D, t: number) {
  const { oval } = brush(c)
  const { sin, cos } = Math
  for (let i = 0; i < 7; i++)
    oval(
      320,
      228,
      116 - i * 14,
      (116 - i * 14) * groundScale,
      sin(t * 9 + i) + cos(t * 14) > 0.5 ? 'ff932009' : 'ff932003',
    )
}
export function hearth(
  c: CanvasRenderingContext2D,
  t: number,
  state: CampState,
) {
  const { oval, line, dot, poly } = brush(c),
    r = random(528)
  const { sin, cos, round } = Math
  const ink = '231d27'
  for (let i = 0; i < 16; i++) {
    let a = i * 0.393,
      x = 320 + cos(a) * 24,
      y = 231 + sin(a) * 24 * groundScale
    const w = 3 + r(4),
      h = 2 + r(2)
    x += r(3) - 1
    y += r(2) - 1
    poly(
      '4c3030',
      x - w,
      y,
      x - 2,
      y - h,
      x + w - 1,
      y - h + 1,
      x + w,
      y + 2,
      x + 1,
      y + h,
      x - w,
      y + 2,
    )
    poly('956049', x - w, y, x - 1, y - h, x + w - 1, y - h + 1, x + 1, y + 1)
    dot(x - 2, y - h, 'eb9050', w)
    dot(x - w, y + 1, '593b38', 2)
  }
  oval(320, 231, 21, 12, ink)
  if (state.fire < 3) {
    for (let i = 0; i < 8; i++) {
      const a = i * 2.31
      line(
        '946342',
        320 + 12 * sin(a),
        229 + 7 * cos(a),
        320 - 12 * sin(a),
        230 - 7 * cos(a),
      )
    }
    if (!state.fire) {
      if (state.time < state.smokeUntil) {
        const age = state.time - state.smokeUntil + 2.55
        for (let i = 0; i < 13; i++)
          dot(309 + r(22), 225 + r(9), age < 0.5 ? 'ffbc55' : '9e5036', 2, 2)
        smoke(c, age)
      }
      // A spent fire leaves a few embers glowing in the ash.
      const spent = state.time - state.burnUntil
      if (state.burnUntil && spent >= 0 && spent < 150) {
        const glow = 1 - spent / 150
        for (let i = 0; i < 11; i++) {
          const pulse = sin(t * 2.1 + i * 1.7)
          if (pulse > 0.8 - glow)
            dot(
              310 + r(20),
              227 + r(7),
              pulse > 0.6 ? 'ff9a3c' : 'b44a2a',
              2,
              1,
            )
        }
      }
      return
    }
    if (state.fire === 1 && state.time - state.ignited < 0.48) {
      for (let j = 0; j < 13; j++) {
        const u = (state.time - state.ignited) * 2
        const x = 320 + (r(42) - 21) * u,
          y = 226 - r(33) * u + 13 * u * u
        line('ffdf7e', x, y, x + 1, y + 2)
      }
    }
    c.save()
    c.translate(320, 231)
    c.scale(state.fire * 0.33, state.fire * 0.34)
    c.translate(-320, -231)
  }
  oval(320, 230, 19, 10, 'aa432a')
  for (let i = 0; i < 36; i++) dot(306 + r(29), 226 + r(9), 'ffab37', 2)
  for (const d of [-1, 1]) {
    line(ink, 320 + d * 8, 224, 320 - d * 11, 237)
    oval(320 + d * 10, 236, 4, 3, '5b2822')
    oval(320 + d * 10, 236, 2, 2, 'ed7335')
  }
  for (let i = 0; i < 6; i++) oval(320, 225, 51 - i * 6, 29 - i * 3, 'ff8a190c')
  for (let i = 0; i < 10; i++) {
    const x = 305 + i * 3.25,
      y = 230 + r(4),
      h = Math.floor(
        (7 + Math.floor(3 + 5 * sin(8 * t + i * 23 + sin(i * 9) * 2) + r(8))) *
          state.blaze,
      )
    const w = round(3 * sin(t * 10 + i * 4))
    for (const [j, color] of ['ed5927', 'ffac32', 'fff6ae'].entries()) {
      const k = h * (1 - j * 0.28)
      poly(
        color,
        x - 5 + j,
        y - 2,
        x + w,
        y - k * 0.55,
        x + 2 - w,
        y - k,
        x + 5 - j,
        y - 3,
        x,
        y,
      )
    }
  }
  for (let i = 0; i < Math.ceil(8 * state.blaze); i++) {
    const u = (t * 0.6 + r()) % 1
    dot(
      300 + r(38) + u * 9 + sin(u * 8 + i) * 2,
      222 - u * 44,
      u < 0.55 ? 'fff791' : 'ff9544',
      1,
      2,
    )
  }
  if (state.fire < 3) {
    c.restore()
    return
  }
  if (state.kettle === 'packed' && state.meal === null) return
  for (const d of [-1, 1]) {
    line(
      ink,
      320 + d * 20,
      233,
      320 + d * 15,
      214,
      320 + d * 14,
      214,
      320 + d * 18,
      234,
    )
    line('bc7334', 320 + d * 16, 231, 320 + d * 14, 214)
  }
  dot(302, 213, ink, 36, 2)
  line('995133', 304, 214, 335, 214)
  if (state.meal !== null) {
    const fruit = state.meal === 0
    poly(ink, 304, 203, 337, 203, 333, 213, 309, 213)
    dot(333, 203, '392c32', 18, 4)
    line('dc985e', 337, 204, 351, 204)
    line('ff9945', 308, 210, 319, 212, 332, 210)
    oval(320, 203, 17, 6, 'c99e75')
    oval(320, 203, 15, 5, '2b2530')
    oval(320, 203, 13, 4, fruit ? 'e7af56' : 'ab5026')
    for (let i = 0; i < 9; i++) {
      const x = 320 + sin(i * 9) * 11,
        y = 202 + 2 * cos(i * 7)
      if (!fruit) line('ffcf74', x - 3, y, x, y + 1, x + 2, y)
      oval(x, y - 1, 2, 1, fruit ? '802742' : i % 2 ? '829454' : 'f2d098')
      dot(x, y - 2, fruit ? 'ff7b92' : 'fff4cf')
    }
    for (let i = 0; i < 16; i++) {
      const f = (t * 0.56 + i / 16) % 1
      oval(
        319 + sin(i * 74) * 8 + f * 9 + sin(f * 8 + t),
        201 - 34 * f,
        1 + f * 2,
        2,
        f < 0.45 ? 'ffefd551' : 'ffe6ce26',
      )
    }
    return
  }
  const pour = state.pour
  if (pour > 0) {
    c.save()
    c.translate(320 - 13 * pour, 208 - 9 * pour)
    c.rotate(-0.75 * pour)
    c.translate(-320, -208)
  }
  // Enamel kettle, raised bail and spout
  line(ink, 313, 205, 314, 196, 317, 193, 323, 193, 326, 196, 327, 205)
  dot(317, 193, ink, 7, 2)
  poly(ink, 314, 207, 305, 202, 309, 211, 315, 213)
  line('f3bc6a', 304, 202, 307, 202, 313, 206)
  oval(320, 208, 10, 6, ink)
  oval(320, 208, 9, 5, '36303a')
  oval(320, 204, 8, 3, '655558')
  oval(320, 203, 7, 2, ink)
  line('b39377', 313, 203, 317, 202, 322, 202)
  dot(318, 201, ink, 4, 2)
  dot(313, 205, 'eca966', 2, 5)
  line('ff8f34', 311, 210, 315, 213, 325, 213, 329, 210)
  if (pour > 0) {
    c.restore()
    oval(291, 230, 6, 4, 'd8c79c')
    oval(291, 227, 6, 2, '693724')
    if (pour > 0.7) line('edb365', 295, 206, 291, 226)
  }
  for (let i = 0; i < 14; i++) {
    const u = (t * 0.35 + i / 14) % 1
    oval(
      305 + u * (13 + sin(t * 1.8 - 6.4) * 6) + 3 * sin(u * 9 + t),
      200 - u * 35,
      1 + u * 3,
      2,
      u < 0.5 ? 'ffefd54b' : 'ffe6ce21',
    )
  }
}
