import { brush, random } from '../pixels'

// Tensioned fly, crossing poles, inner mesh and a rolled vestibule.
export function tent(c: CanvasRenderingContext2D) {
  const { poly, line, dot, oval } = brush(c),
    r = random(823)
  const ink = '171923'
  for (let i = 0; i < 180; i++) {
    const x = 66 + r(99),
      y = 53 + r(16)
    line('10101e42', x, y, x - 44 - r(16), y - 21 - r(4))
  }
  oval(93, 62, 62, 11, '19182396')
  line('67625c', 14, 57, 51, 22, 90, 15, 169, 70)
  line(ink, 12, 61, 14, 55)
  line('d7b378', 168, 74, 169, 68)
  poly(
    ink,
    28,
    55,
    42,
    29,
    56,
    16,
    73,
    10,
    96,
    10,
    117,
    16,
    134,
    32,
    151,
    62,
    102,
    74,
  )
  poly(
    '353344',
    29,
    53,
    43,
    29,
    57,
    16,
    73,
    10,
    97,
    10,
    118,
    17,
    132,
    31,
    148,
    60,
    99,
    70,
  )
  poly(
    '484153',
    34,
    49,
    52,
    22,
    62,
    15,
    79,
    10,
    99,
    11,
    116,
    16,
    88,
    45,
    84,
    64,
    59,
    57,
  )
  poly(
    '61505a',
    48,
    29,
    65,
    14,
    75,
    11,
    100,
    12,
    115,
    17,
    96,
    29,
    80,
    56,
    74,
    60,
    77,
    33,
  )
  poly('79605c', 60, 18, 78, 11, 99, 12, 114, 17, 91, 25, 81, 38, 79, 24)
  poly('995f47', 80, 65, 94, 35, 107, 20, 116, 17, 129, 27, 150, 61, 99, 70)
  poly('d18a53', 86, 65, 107, 26, 116, 21, 124, 27, 147, 60, 102, 69)
  poly('edaa62', 99, 65, 109, 28, 117, 24, 129, 41, 134, 61)
  poly('674034', 99, 68, 106, 40, 114, 31, 121, 31, 128, 38, 143, 62)
  poly('251f29', 101, 68, 108, 42, 115, 33, 122, 34, 127, 41, 141, 61)
  poly('442b2b', 104, 67, 109, 49, 125, 45, 139, 62)
  poly('734232', 104, 67, 111, 57, 133, 54, 139, 62)
  oval(122, 59, 10, 3, 'c4773e')
  line('ebaf67', 114, 57, 123, 56, 131, 58)
  poly('ffc87d', 101, 65, 109, 37, 111, 48, 108, 64)
  poly('c07842', 125, 35, 132, 49, 145, 61, 136, 49)
  line('ffe197', 100, 67, 108, 39, 114, 32, 121, 32, 127, 37, 141, 62)
  line('85543c', 104, 51, 111, 52)
  line('85543c', 130, 50, 137, 48)
  // Broken bands of reflected light across the weave
  c.save()
  c.globalCompositeOperation = 'source-atop'
  const fleck = random(135)
  for (let i = 0; i < 760; i++) {
    const x = 28 + fleck(122),
      y = 10 + fleck(60)
    line(
      i % 3 ? '18132416' : 'ffd5ad15',
      x,
      y,
      x + (90 - x) * fleck(0.065),
      y - fleck(4),
    )
  }
  c.restore()
  // Ridges of fabric catch the grazing light.
  for (let i = 0; i < 45; i++) {
    const x = 37 + r(58),
      y = 53 + (x - 37) * 0.24 - r(4)
    line(
      i % 2 ? '1e23354b' : 'bc8d6940',
      x,
      y,
      x + (75 - x) * 0.3 + r(6),
      y - r(17),
    )
  }
  line(
    '25202a',
    31,
    54,
    48,
    28,
    64,
    16,
    80,
    12,
    96,
    11,
    115,
    16,
    127,
    24,
    140,
    41,
    151,
    61,
  )
  line('c59a75', 85, 11, 100, 12, 115, 17, 126, 25, 138, 41, 148, 60)
  line(ink, 39, 55, 56, 31, 69, 18, 81, 13, 99, 11)
  line('73636a', 40, 55, 57, 31, 70, 18, 81, 14)
  line(ink, 79, 65, 91, 39, 102, 25, 116, 17)
  line('e1ab73', 80, 65, 92, 39, 103, 25, 116, 18)
  poly('302839', 28, 52, 100, 68, 150, 60, 152, 64, 101, 74, 26, 56)
  line('ab7051', 29, 53, 99, 69, 150, 61)
  line('aa8e72', 96, 32, 67, 82)
  dot(66, 79, ink, 2, 6)
  poly('424449', 101, 71, 135, 65, 150, 71, 118, 78)
  line('94826d', 105, 72, 135, 66, 139, 67)
  for (let j = 0; j < 3; j++)
    line('ac6840', 110 + j * 2, 73 + j, 140 + j * 2, 68 + j)
  for (let i = 0; i < 370; i++) dot(38 + r(110), 61 + r(11), '241e2a28', r(3))
}
export function fly(c: CanvasRenderingContext2D, t: number) {
  const { poly, line } = brush(c)
  const k = Math.round(1.5 * Math.sin(t * 1.8 - 2))
  poly('d6904d', 109, 53, 109 + k, 64, 100, 67)
  line('ffe099', 108, 53, 103 + k, 65)
  line('a85a37', 110, 54, 109 + k, 64)
  line('f7bf76', 132, 50, 138 + k, 60, 144, 61)
}
// The door zipped shut, with the sleeper's shape on the lit canvas. The
// lantern inside fades once they have settled.
export function shut(
  c: CanvasRenderingContext2D,
  t: number,
  closed: number,
  asleep: boolean,
  lampOut: number,
) {
  const { poly, line, dot } = brush(c)
  const top = 31,
    base = 67
  // The zip runs from the peak to the ground.
  const y = top + (base - top) * closed
  c.save()
  c.beginPath()
  c.rect(90, top - 2, 62, y - top + 2)
  c.clip()
  poly('8e5136', 100, 68, 107, 41, 114, 31, 121, 31, 128, 38, 143, 62)
  poly('c4773e', 102, 67, 109, 41, 115, 33, 120, 33, 126, 40, 139, 62)
  poly('e09a55', 105, 66, 111, 45, 116, 36, 120, 36, 125, 45, 134, 62)
  poly('f3b86c', 109, 65, 114, 48, 118, 43, 122, 49, 128, 62)
  // Folds pulled towards the zip
  line('a8623a', 107, 50, 113, 47, 118, 48)
  line('a8623a', 104, 60, 111, 56, 119, 57)
  line('a8623a', 120, 47, 126, 45, 130, 47)
  line('a8623a', 121, 57, 130, 53, 135, 55)
  if (asleep) {
    // A slow breath lifts the shoulder of the sleeping bag.
    const breath = Math.round(0.5 + 0.8 * Math.sin(t * 1.25))
    poly(
      '7c4433b8',
      103,
      67,
      106,
      61,
      112,
      57 - breath,
      118,
      57 - breath,
      125,
      59,
      134,
      61,
      140,
      62,
    )
    // Head on the pillow
    poly('7c4433b8', 104, 65, 104, 59, 107, 56, 111, 57, 112, 63)
  }
  c.restore()
  line('6d3b30', 118, top, 120, Math.max(top, y - 1))
  for (let j = top + 1; j < y; j += 3) dot(118 + (j - top) / 18, j, 'ffe0a0')
  if (closed > 0 && closed < 1) dot(118 + (y - top) / 18, y, 'fff3c4', 3, 3)
  line('ffe197', 100, 67, 108, 39, 114, 32, 121, 32, 127, 37, 141, 62)
  // Without the lantern only the outside light is left on the canvas.
  if (lampOut > 0) {
    c.save()
    c.globalCompositeOperation = 'source-atop'
    c.globalAlpha = 0.5 * lampOut
    poly('2a2137', 78, 68, 92, 33, 108, 18, 118, 16, 131, 28, 152, 62, 100, 74)
    c.restore()
  }
}
