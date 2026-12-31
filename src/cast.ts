import { brush } from './pixels'

function stamp(
  c: CanvasRenderingContext2D,
  x: number,
  y: number,
  colors: Record<string, string>,
  mask: string,
) {
  const { dot } = brush(c)
  mask
    .trim()
    .split('\n')
    .forEach((row, j) => {
      for (let i = 0; i < row.length; i++)
        if (colors[row[i]]) dot(x + i, y + j, colors[row[i]])
    })
}
export type Playing = {
  kind: 'guitar' | 'flute' | null
  since: number
  note: number
}
function guitar(c: CanvasRenderingContext2D) {
  const { oval, line, dot, poly } = brush(c)
  // Neck rises to the right, body across the lap.
  line('2c1d1f', 281, 204, 300, 194)
  line('5a3a28', 281, 203, 300, 193)
  poly('2c1d1f', 299, 191, 305, 189, 307, 193, 301, 196)
  dot(302, 191, 'b79a6e', 2, 1)
  oval(272, 210, 9, 6, '2a1a1c')
  oval(280, 206, 6, 5, '2a1a1c')
  oval(272, 209, 8, 5, 'a8683a')
  oval(280, 205, 5, 4, 'b8763f')
  line('dca066', 266, 206, 271, 204, 277, 203)
  oval(276, 207, 2, 2, '23161a')
  line('e0c79a', 268, 210, 299, 194)
}
function bansuri(c: CanvasRenderingContext2D, lifted: number) {
  const { line, dot } = brush(c)
  line('2a1b1a', 273, 190, 304, 199)
  line('b98a52', 273, 189, 304, 198)
  line('e2bd7d', 276, 189, 290, 193)
  for (const [x, y] of [
    [287, 193],
    [290, 194],
    [293, 195],
    [296, 196],
    [299, 197],
  ])
    dot(x, y, '3b2620', 1, 1)
  dot(303, 197, '6a3d2a', 2, 2)
  if (lifted >= 0) dot(287 + lifted * 3, 191 + lifted, 'c98e5e', 2, 1)
}
export function rider(
  c: CanvasRenderingContext2D,
  t: number,
  lift: number,
  hasCup = true,
  play: Playing = { kind: null, since: 9, note: 0 },
) {
  if (play.kind) lift = 0
  const { dot, line, poly, oval } = brush(c)
  const ink = '111523',
    shadow = '152330',
    teal = '225064',
    light = '407179'
  // Seated three-quarter pose, one boot tucked back.
  for (const i of [0, 1]) {
    const x = 284 - i * 8,
      y = 209 + i * 4,
      ankle = x + 9 - i * 6
    poly(
      ink,
      255,
      213,
      x - 4,
      y - 3,
      x + 3,
      y - 2,
      x + 6,
      y + 3,
      ankle + 4,
      y + 18,
      ankle - 3,
      y + 20,
      x - 3,
      y + 6,
      264,
      222,
      256,
      219,
    )
    poly(
      i ? '28293b' : '353141',
      257,
      213,
      x - 4,
      y - 2,
      x + 3,
      y,
      x + 4,
      y + 3,
      ankle + 3,
      y + 17,
      ankle - 1,
      y + 16,
      x - 3,
      y + 3,
      266,
      219,
    )
    line('9c6045', 269, 212, x - 3, y - 3, x + 3, y - 1, ankle + 4, y + 15)
    line('544049', x - 7, y + 2, x, y + 1, x - 2, y + 4)
    line('151829', ankle - 3, y + 14, ankle + 3, y + 12)
    poly(
      '231b23',
      ankle - 4,
      y + 16,
      ankle + 3,
      y + 15,
      ankle + 7,
      y + 19,
      ankle + 12,
      y + 20,
      ankle + 11,
      y + 23,
      ankle - 4,
      y + 24,
    )
    poly(
      '604039',
      ankle - 3,
      y + 17,
      ankle + 2,
      y + 16,
      ankle + 9,
      y + 21,
      ankle - 1,
      y + 22,
    )
    line('ce8150', ankle + 1, y + 16, ankle + 5, y + 20, ankle + 10, y + 20)
    dot(ankle, y + 18, 'b98761', 3)
  }
  c.save()
  c.translate(0, +(Math.sin(t * 1.9) > 0.42))
  // Hood, back panel, gathered hem and quilted shoulder.
  poly(
    shadow,
    252,
    218,
    250,
    210,
    252,
    198,
    257,
    190,
    270,
    188,
    278,
    197,
    278,
    209,
    272,
    216,
    260,
    220,
  )
  poly(
    teal,
    253,
    215,
    252,
    201,
    258,
    191,
    269,
    190,
    275,
    197,
    270,
    209,
    265,
    216,
  )
  poly('193345', 251, 214, 252, 200, 258, 194, 257, 205, 266, 214, 259, 217)
  poly(light, 257, 196, 262, 190, 272, 193, 274, 199, 265, 197)
  line('648189', 252, 204, 253, 198, 257, 193)
  line('101f32', 252, 211, 258, 213, 264, 211)
  line('101f32', 252, 205, 258, 207, 263, 205)
  line('295065', 252, 215, 260, 217, 265, 215)
  line('c38959', 273, 193, 276, 204, 278, 207)
  // Knit watch cap, shadowed hair and a rim of light down the cheek.
  stamp(
    c,
    258 + Math.round(lift * 2),
    173,
    {
      n: '181b2e',
      k: '10131c',
      b: '343e55',
      m: '4f6074',
      w: '908d88',
      a: 'b3a68e',
      s: '533337',
      f: '9e5741',
      l: 'ed9a58',
      g: 'ffc37c',
    },
    `
.......bbb
.....bmmmbbb
...bmmmbbbbbbn
..bmmbbbbnnnnbb
..mbbbbnnnnnnnnb
.bbbbnnnnnnnnbbbm
.bbbnnnnbbmmmwwwaa
.nnnnbmmwwwaaaaag
.bmmwwwaaaabbbbbb
.wwaaabbbnnnnnnnnl
.bbbnnnnkkkkkkkkkl
..knkkkkkkkkkkskfl
..kkkkkkkkkkkkskfg
...kkkkkkksfskksflg
...nkkkkkksfsssfll
....kkkkkkkssssfll
.....nkkksssssffl
......sssssssffl
......sssssfffl`,
  )
  poly('16283c', 250, 193, 255, 187, 261, 188, 265, 194, 256, 198)
  line('466473', 251, 192, 255, 188, 260, 189)
  poly(
    '482636',
    255,
    190,
    261,
    187,
    268,
    191,
    276,
    188,
    277,
    195,
    269,
    198,
    261,
    196,
  )
  line('a24a3e', 259, 188, 269, 192, 276, 190)
  line('bf9d75', 263, 193, 269, 195, 276, 192)
  line('723337', 271, 196, 274, 202, 275, 204)
  const fresh = play.since < 0.35
  if (play.kind === 'flute') bansuri(c, fresh ? play.note : -1)
  // Sleeve pivots at the elbow. The cup follows the hand. With an
  // instrument the far hand frets the neck or covers the upper holes.
  const u =
      play.kind === 'guitar'
        ? 293
        : play.kind === 'flute'
          ? 286
          : 284 - Math.round(lift * 7),
    v =
      play.kind === 'guitar'
        ? 197 - +(fresh && play.note > 2)
        : play.kind === 'flute'
          ? 191
          : 204 - Math.round(lift * 16)
  poly('152738', 262, 204, u - 2, v - 1, u + 1, v + 5, 268, 212, 262, 210)
  poly(teal, 264, 204, u - 3, v - 1, u - 2, v + 4, 268, 210)
  line('bd8456', 267, 203, u - 2, v - 2)
  line('78918b', u - 5, v - 1, u - 4, v + 4)
  // Keep the body above the far sleeve and below the strumming hand.
  if (play.kind === 'guitar') guitar(c)
  oval(u, v + 2, 3, 3, 'ab6745')
  if (hasCup && !play.kind) {
    dot(u, v - 2, '4a3330', 7, 7)
    dot(u + 1, v - 2, 'b48c62', 6, 5)
    dot(u, v - 3, 'ffe7ae', 8)
    dot(u + 1, v - 2, '583428', 5)
    line('ffc279', u - 2, v + 1, u + 1, v, u + 2, v + 1)
  }
  poly(
    shadow,
    257,
    199,
    262,
    195,
    267,
    197,
    272,
    206,
    267,
    212,
    261,
    209,
    258,
    205,
  )
  poly(teal, 258, 198, 262, 195, 266, 197, 270, 204, 266, 210, 260, 206)
  poly(light, 261, 196, 265, 197, 269, 204, 266, 205, 264, 201)
  line('203346', 259, 202, 263, 203, 267, 200)
  line('203346', 261, 207, 266, 207, 269, 204)
  line('e3a264', 265, 196, 268, 200, 268, 202, 271, 204)
  if (play.kind) {
    // Near hand: strums across the soundhole, or stops the lower holes.
    const strum =
      play.kind === 'guitar' && fresh
        ? Math.round(3 * Math.cos(play.since * 18))
        : 0
    const x = play.kind === 'guitar' ? 274 : 296,
      y = play.kind === 'guitar' ? 207 + strum : 195
    poly('152738', 265, 205, x - 3, y - 2, x - 1, y + 3, 268, 211)
    poly(teal, 266, 205, x - 3, y - 1, x - 2, y + 2, 268, 209)
    line('78918b', x - 5, y - 1, x - 4, y + 2)
    oval(x, y, 3, 2, 'ab6745')
    dot(x - 1, y - 1, 'd58a5c', 2, 1)
  }
  c.restore()
}

export function dog(c: CanvasRenderingContext2D, t: number) {
  const colors = {
    k: '37212a',
    b: '783733',
    r: '82412b',
    o: 'aa5730',
    g: 'df8740',
    l: 'f2b965',
    w: 'ffdf9c',
    s: 'be784b',
    a: 'a16348',
    c: '295253',
  }
  const { oval, line } = brush(c)
  const y = +(Math.sin(t * 2.4) > 0)
  oval(379, 233, 20, 9, colors.k)
  oval(380, 231 + y, 18, 9, colors.r)
  oval(380, 229 + y, 16, 8, colors.o)
  oval(378, 227 + y, 12, 5, colors.g)
  oval(375, 227 + y, 7, 5, colors.l)
  oval(384, 231 + y, 7, 5, colors.o)
  oval(383, 231 + y, 6, 5, colors.g)
  line(colors.l, 380, 227 + y, 382, 226 + y, 386, 227 + y, 388, 229 + y)
  line(colors.r, 389, 228 + y, 391, 230 + y, 390, 233 + y, 384, 235 + y)
  line(colors.s, 372, 232, 375, 230, 374, 233, 378, 232, 376, 234)
  line(colors.b, 369, 237, 376, 235, 386, 235, 394, 231)
  oval(363, 238, 13, 3, colors.s)
  oval(360, 237, 10, 2, colors.w)
  line('b5774d', 354, 239, 356, 237)
  stamp(
    c,
    368,
    232,
    colors,
    `
........................ooob
.....................ooorrbb
..................goooorrrbb
..............gggooooorrrrb
...wwlllggggggoooooorrrrbb
.wwwwwllgggoooooorrrrrbb
..wwllsssoooooorrrrrbb
....ssaaaarrrrrrrbbb
........abbbbbbbb`,
  )
  line(colors.l, 373, 236, 377, 236, 375, 237, 381, 236)
  line(colors.g, 386, 235, 390, 234, 393, 232)
  const ear = t % 6.5 < 0.18
  stamp(
    c,
    349,
    215,
    colors,
    (ear
      ? `
.......g..........gg
......glg.......gllg
......gllg.....glsog`
      : `
...................g
.....gg..........ggg
.....glgg......ggsog`) +
      `
.....glslgggggglssog
.....glsslooooogsaog
.....glsoggooooogoor
.....gggggooooogooorc
....glggggooooogoorrcc
....glggggooooggoorrcc
...glwwggoooogllgorrcc
...glllggoooolllgorrcc
..lgkkglgoookkkloorrc
..lglllwlooogllwoorrc
..lwwwwwllgllwwwwoorc
.wwwwwwwwwwwwwwwsooac
kkkkwwwwwwwwwwwsssaac
.kkkwwwwwwwwwwsssaab
..assskksswwssssaaa
....assssssssaaaa
.......aaaaaaa`,
  )
}
