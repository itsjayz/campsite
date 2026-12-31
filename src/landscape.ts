import { horizon } from './evening'
import type { Evening } from './clock'
import { wilderness, reflection, ripples } from './art'
import { falls } from './assets/falls'
import { daybreak } from './assets/daybreak'
import { escarpment } from './assets/escarpment'
import { projected, lip, totalDrop, rises } from './elevation'
import { steps, pathPoint } from './assets/steps'
import { brush, random } from './pixels'
import { Raster } from './raster'
import {
  bounds,
  rim,
  west,
  east,
  bottom,
  paths,
  grove,
  point,
  bluff,
  bike,
  pines,
  rocks,
} from './trail'

import type { WorldRenderer } from './renderer'
import { woodland } from './assets/woodland'
import { boulder, motorcycle, post } from './assets/trailside'
import { gravelRoad } from './assets/ride'
import { fern } from './assets/pine'

const { sin, cos, floor } = Math
const grass = [
  '242737',
  '2d3441',
  '394446',
  '4a534c',
  '5c6152',
  '747254',
  '939065',
]
const gravel = [
  '413c46',
  '55494b',
  '695752',
  '806955',
  '90745a',
  'aa8964',
  'c09b6c',
]
const pick = (colors: string[], v: number) =>
  colors[Math.min(colors.length - 1, Math.max(0, floor(v)))]
const backdrop = bounds
// The lake and range sit on their own canvas, far behind the mountain.
function distance(
  target: CanvasRenderingContext2D,
  seed: ReturnType<typeof random>,
) {
  const c = new Raster(bounds.width, bounds.height)
  c.save()
  c.translate(-bounds.x, -bounds.y)
  wilderness(c, bounds.x, bounds.width, seed)
  c.restore()
  c.copyRows(1900, 2400, 500)
  c.flush(target)
}
function hill(target: CanvasRenderingContext2D) {
  const c = new Raster(backdrop.width, bounds.height - totalDrop)
  const { dot, oval, line } = brush(c),
    r = random(729)
  c.translate(-bounds.x, -bounds.y)
  // The western promontory drops to the water along its whole southern side.
  const wall = random(5150)
  for (const [tone, depth] of [
    ['192338', 185],
    ['1f283a', 140],
    ['282f40', 96],
  ] as const)
    for (let y = 60; y < 760; y += 2)
      for (let x = west(y) - 3; x < west(y + 2) + 3; x += 3)
        dot(x, y, tone, 4, depth + 20 * sin(x / 37) + wall(34))
  // A shelf over the lake, with deeper rock faces on its exposed side.
  for (let y = 0; y < 2130; y += 2) {
    const x = west(y),
      edge = east(y)
    if (y > 33) {
      const slope = Math.min(1, (y - 33) / 92)
      dot(x - (96 - r(15)) * slope, y, '192338', 126, 3)
      dot(x - (48 - r(10)) * slope, y, '232b3d', 104, 3)
      dot(x - (16 - r(6)) * slope, y, '303647', 75, 3)
    }
    if (y > 1840) dot(-50, y, '151e2b', 1130, 3)
    if (y > 119) dot(edge, y, '1e2330', 1050, 3)
  }
  c.save()
  c.beginPath()
  for (let x = west(0); x < east(0); x += 3) c.lineTo(x, rim(x) - 8 + r(5))
  for (let y = rim(east(0)); y < 2000; y += 3) c.lineTo(east(y) + 3, y)
  for (let x = 1100; x > -100; x -= 3) c.lineTo(x, bottom(x) + 140)
  for (let y = 1995; y >= 22; y -= 3) c.lineTo(west(y) - 6 + r(4), y)
  c.closePath()
  c.clip()
  function field(x: number, y: number) {
    return (
      3.1 +
      0.64 * sin((y - 1260) / 49 + x / 149) +
      0.55 * sin(y / 92 + x / 65) +
      0.45 * cos(x / 31 - y / 45) +
      0.27 * sin(x / 13 + y / 11) +
      0.21 * cos(y / 5 + x / 8) -
      Math.max(0, x - east(y) + 80) / 76 -
      Math.max(0, y - bottom(x) + 44) / 53
    )
  }
  for (let y = -35; y < 2010; y += 3) {
    for (let x = y < 520 ? -1010 : -365; x < (y < 520 ? 1990 : 1530);) {
      const w = 5 + floor(r(11))
      dot(x, y, pick(grass, field(x, y) + r(0.55)), w, 4)
      x += w
    }
  }
  // Irregular drifts of straw, in angled clusters instead of a tile grid.
  for (let i = 0; i < 31300; i++) {
    const x = r(1780) - 330,
      y = r(2040) - 32,
      v = field(x, y) + r(1.6) - 0.42
    const h = r(9) + 2
    for (let j = 0; j < 12; j++) {
      const k = r(22),
        u = x + k,
        w = y + r(10) - k * 0.22,
        l = h * r()
      line(pick(grass, v + r(1.4) - 0.6), u, w, u + l * r(0.55), w - l)
    }
  }
  for (let i = 0; i < 6100; i++) {
    const x = r(1110) - 70,
      y = r(1950),
      w = r(9)
    line('1a23353b', x, y, x + w, y - 2)
    dot(x, y - 2, 'd4b67770', r(3))
  }
  // The outer promontories share the same straw and shade at equal density.
  const outer = random(2101)
  const lobeX = () => (outer() < 0.55 ? -1000 + outer(670) : 1450 + outer(510))
  for (let i = 0; i < 5600; i++) {
    const x = lobeX(),
      y = outer(520) - 32,
      v = field(x, y) + outer(1.6) - 0.42
    const h = outer(9) + 2
    for (let j = 0; j < 12; j++) {
      const k = outer(22),
        u = x + k,
        w = y + outer(10) - k * 0.22,
        l = h * outer()
      line(pick(grass, v + outer(1.4) - 0.6), u, w, u + l * outer(0.55), w - l)
    }
  }
  for (let i = 0; i < 1500; i++) {
    const x = lobeX(),
      y = outer(480),
      w = outer(9)
    line('1a23353b', x, y, x + w, y - 2)
    dot(x, y - 2, 'd4b67770', outer(3))
  }
  // Contour highlights along the lip and a cooler bank below it.
  const banks = random(373)
  for (const { top, foot } of rises) {
    for (let x = -50; x < 1020; x += 2) {
      const offset =
        23 * sin(x / 110 + top) + 10 * cos(x / 34 + foot) + banks(8)
      const crest = top + offset
      const density = 4 + 3 * sin(x / 73 + foot) + 1.6 * cos(x / 16)
      for (let k = 0; k < density; k++) {
        const y = crest + 12 + banks(70) - banks(84)
        line('d9b57436', x, y, x + banks(5), y - banks(14))
      }
      for (let k = 0; k < density * 1.4; k++) {
        const y = foot + offset + banks(67) - banks(75)
        line('1b223632', x, y, x + banks(23), y - banks(8))
      }
    }
  }
  // Tangents are shared between segments, keeping both arms of the fork smooth.
  for (const [branch, path] of paths.entries()) {
    for (let i = 0; i < path.length - 1; i++) {
      for (let j = 0; j < 85; j++) {
        const { x, y } = pathPoint(path, i, j / 85)
        const w =
          (branch > 5 ? 11 : y < 400 ? 23 : 37) +
          5 * sin(x / 31) +
          3 * cos(y / 13)
        c.globalAlpha = branch > 5 ? 0.049 : y < 400 ? 0.09 : 1
        oval(x, y, w + r(6), w * 0.62 + r(4), '594c4777')
        oval(x, y, w - 4 + r(5), w * 0.57, '806855')
        for (let l = 0; l < 15; l++) {
          const a = r(6.28),
            u = x + cos(a) * (w + r(13)),
            v = y + sin(a) * (0.61 * w + r(7))
          line(r() < 0.5 ? '9a785978' : '4a514672', u, v, u + r(6), v - r(6))
        }
      }
    }
  }
  c.globalAlpha = 1
  for (const [branch, path] of paths.entries()) {
    c.globalAlpha = branch > 5 ? 0.38 : 1
    for (let i = 1; i < path.length; i++) {
      const [x, y] = path[i - 1],
        [u, v] = path[i]
      for (let j = 0; j < 700; j++) {
        const t = r(),
          a = x + (u - x) * t + r(50) - 25,
          b = y + (v - y) * t + r(30) - 15
        const len = r(0.08)
        line(
          pick(gravel, r(6)) + '73',
          a,
          b,
          a + len * (u - x),
          b + len * (v - y),
        )
        if (r() < 0.15) dot(a, b, '47383897', r(4))
      }
    }
  }
  c.globalAlpha = 1
  function clearingPatch(
    x: number,
    y: number,
    w: number,
    h: number,
    stone: boolean,
  ) {
    for (let i = 0; i < (stone ? 5100 : 2250); i++) {
      const a = r(6.28),
        d =
          Math.sqrt(r()) *
          (stone ? 1 : 1 + 0.09 * sin(4 * a) + 0.07 * cos(7 * a)),
        u = x + cos(a) * w * d,
        v = y + sin(a) * h * d
      const colors = stone
        ? ['393742', '45434a', '555054', '62595a', '796764']
        : ['535642', '6c694d', '7c744e', '928052', 'af905e']
      dot(
        u,
        v,
        pick(colors, 2.9 - d * 1.7 + r(1.7) + 0.42 * sin(u / 22 + v / 17)) +
          (stone ? 'ab' : d > 0.8 ? '1b' : '38'),
        3 + r(16),
        2 + r(5),
      )
      if (r() < 0.15) dot(u, v, 'e0c29083', r(3))
    }
  }
  clearingPatch(grove.x, grove.y, 296, 139, false)
  clearingPatch(point.x, point.y, 262, 128, false)
  clearingPatch(bluff.x, bluff.y, 250, 124, false)
  clearingPatch(228, 238, 316, 155, false)
  clearingPatch(396, 693, 118, 41, false)
  clearingPatch(384, 1220, 125, 63, false)
  clearingPatch(bike.x - 20, bike.y - 4, 166, 77, true)
  // Broken rim, with tufts catching the last light.
  for (let j = 23; j < 1900; j++) {
    const x = west(j) + r(6)
    line('191f2f9c', x - 14, j + 3, x, j)
    line('b4a47399', x, j, x + 3, j - r(8))
    const u = east(j)
    dot(u - r(4), j, '22283ac2', 32 + r(20), 3)
    dot(u + 24 + r(10), j, '151e29b5', 180, 3)
    line('56554e', u - 5, j, u, j - r(7))
    if (j % 2 === 0) {
      const y = bottom(j / 2)
      dot(j / 2, y - r(3), '262534ba', 3, 34 + r(8))
      dot(j / 2, y + 24 + r(7), '141c2be0', 4, 190)
      line('4b4b44', j / 2, y, j / 2 + 2, y - r(8))
    }
  }
  for (let x = west(0); x < east(0); x++) {
    const y = rim(x)
    line('c1ac7887', x, y + 2, x + 2, y - r(10))
  }
  const flowers = random(104)
  for (let i = 0; i < 255; i++) {
    const x = flowers(1650) - 275,
      y = 50 + flowers(1450)
    if (
      y < 490 &&
      (Math.hypot(x - 320, y - 230) < 82 ||
        Math.hypot(x - grove.x, y - grove.y) < 72)
    )
      continue
    const colour = i % 3 ? 'd4b376' : 'b49ca5'
    for (let j = 0; j < 20; j++) {
      const u = x + flowers(51) - 26,
        v = y + flowers(21) - 10,
        h = 4 + flowers(11)
      line('52613e', u, v, u + 3, v - h)
      dot(u + 2, v - h, colour + 'c2', 2, 2)
    }
  }
  for (let i = 0; i < 90; i++) {
    const x = flowers() < 0.5 ? -980 + flowers(640) : 1460 + flowers(480),
      y = 50 + flowers(400)
    if (
      Math.hypot(x - point.x, y - point.y) < 80 ||
      Math.hypot(x - bluff.x, y - bluff.y) < 80
    )
      continue
    const colour = i % 3 ? 'd4b376' : 'b49ca5'
    for (let j = 0; j < 20; j++) {
      const u = x + flowers(51) - 26,
        v = y + flowers(21) - 10,
        h = 4 + flowers(11)
      line('52613e', u, v, u + 3, v - h)
      dot(u + 2, v - h, colour + 'c2', 2, 2)
    }
  }
  const shrubs = random(934)
  for (const [x, y, h] of pines) {
    const s = shrubs
    oval(x - 5, y, 44, 14, '141b2877')
    shade(x, y, h)
    for (let n = 0; n < 15; n++) {
      const a = x + s(142) - 71,
        b = y + s(65) - 34,
        size = 6 + s(20)
      oval(a - 3, b, size, 5, '16233291')
      for (let j = 0; j < 18; j++) {
        const u = a + s(size * 2) - size,
          v = b - s(size * 0.65)
        line('202f32', a, b, u, v)
        oval(u, v, 4, 2, j % 3 ? '334635' : '485137')
        line(j % 3 ? '58613b' : '8f854d', u - 2, v - 2, u + 2, v - 3)
        if (s() < 0.08) dot(u + 1, v - 3, 'c68345', 2, 2)
      }
    }
  }
  // Crowns overlap into one broken shade across the forest floor, thrown the
  // same way from every root, with the trunk's own shadow through it.
  function shade(x: number, y: number, h: number) {
    const s = random(Math.round(x * 7 + y))
    brush(c).poly(
      '16202f4a',
      x + 9,
      y + 2,
      x - h * 0.3,
      y + h * 0.16,
      x - h * 0.33,
      y + h * 0.13,
      x - 9,
      y - 5,
    )
    for (let i = 0; i < 26; i++) {
      const a = s(6.283),
        d = Math.sqrt(s())
      oval(
        x - h * 0.24 + cos(a) * d * h * 0.21,
        y + h * 0.1 + sin(a) * d * h * 0.1,
        12 + s(h * 0.07),
        5 + s(h * 0.03),
        '16203016',
      )
    }
  }
  const undergrowth = random(6120)
  for (const [x, y, h] of [...pines].sort((a, b) => a[1] - b[1]))
    for (let i = 0; i < 5; i++) {
      const a = undergrowth(6.283),
        d = 24 + undergrowth(h * 0.13)
      fern(
        c,
        x + cos(a) * d,
        y + sin(a) * d * 0.6,
        9 + undergrowth(11),
        undergrowth() < 0.38,
        undergrowth,
      )
    }
  c.restore()
  for (let i = 0; i < 4500; i++) {
    const x = west(0) + r(east(0) - west(0)),
      y = rim(x) + r(14)
    line('33434587', x, y, x + r(5), y - 5 - r(6))
  }
  for (let i = 0; i < 1700; i++) {
    const x = r(940),
      y = bottom(x) + r(34)
    line(i % 2 ? '34313a' : '1a2333', x, y, x + r(13), y - 4)
  }
  // Continue the cut bank through the corners of the camera overscan.
  for (let x = -109; x < 1150; x++) {
    const y = bottom(x) + r(7)
    dot(x, y + 27, '151e2b', 1, 350)
    if (x < 13 || x > 944) dot(x, y, '232938', 1, 29)
    for (let i = 0; i < 5; i++) {
      const v = y + r(80)
      line('252e4138', x, v, x + r(16), v - r(9))
    }
  }
  escarpment(c)
  gravelRoad(c)
  const terrain = document.createElement('canvas')
  terrain.width = c.width
  terrain.height = c.height
  c.flush(terrain.getContext('2d')!)
  // Rasterize the ground once at the projected elevations. Props stay
  // upright and use the same projection for their ground contacts.
  target.imageSmoothingEnabled = false
  target.drawImage(terrain, 0, 0)
  let z = 0
  for (const rise of rises) {
    target.save()
    target.beginPath()
    for (let x = bounds.x; x <= backdrop.width + bounds.x; x += 2)
      target.lineTo(x - bounds.x, lip(rise, x) - bounds.y + z)
    target.lineTo(backdrop.width, bounds.height)
    target.lineTo(0, bounds.height)
    target.clip()
    target.clearRect(0, 0, backdrop.width, bounds.height)
    target.drawImage(
      terrain,
      0,
      rise.top - 32 - bounds.y,
      terrain.width,
      100,
      0,
      rise.top - 32 - bounds.y + z,
      terrain.width,
      100 + rise.drop,
    )
    z += rise.drop
    const cut = rise.top - 16 - bounds.y
    target.drawImage(
      terrain,
      0,
      cut,
      terrain.width,
      terrain.height - cut,
      0,
      cut + z,
      terrain.width,
      terrain.height - cut,
    )
    target.restore()
    // The outer face of the western point spans the entire first drop.
    // Stretch it once, continuously, without repeating the lower plate.
    if (rise === rises[0]) {
      const width = Math.floor(west(rise.top) - bounds.x - 7)
      const from = rise.top - 32 - bounds.y
      target.clearRect(0, from, width, 100 + rise.drop)
      target.drawImage(
        terrain,
        0,
        from,
        width,
        100,
        0,
        from,
        width,
        100 + rise.drop,
      )
    }
  }
  // Release the flat painting before anything else is allocated.
  terrain.width = terrain.height = 0
  target.save()
  target.translate(-bounds.x, -bounds.y)
  steps(target)
  target.restore()
}
export function landscape(world: WorldRenderer, clock: Evening) {
  const seed = horizon(world, clock)
  world.recede(
    world.layer('range', -6, (c) => distance(c, seed), false, backdrop),
  )
  daybreak(world, clock)
  world.layer('hill', -5, hill, false, backdrop)
  const shimmer = world.layer(
    'ripples',
    -4,
    (c, t) => {
      c.globalAlpha = 0.22 + 0.78 * clock.sky.night
      ripples(c, t)
    },
    true,
    reflection,
  )
  world.recede(shimmer)
  falls(world)
  world.place(
    {
      id: 'rest',
      pivot: { x: 0, y: 0 },
      bounds: [-61, -47, 122, 61],
      paint: (c) => {
        const { line, dot, oval } = brush(c)
        oval(-6, 1, 53, 9, '1e233388')
        for (const x of [-38, 33]) {
          dot(x, -36, '3b3031', 6, 39)
          dot(x + 4, -36, '926846', 2, 36)
        }
        for (const y of [-34, -25, -14, -9]) {
          dot(-48, y, '372831', 96, 7)
          dot(-48, y, '916a48', 96, 4)
          line('cea170', -48, y, 46, y)
          for (const x of [-36, 35]) dot(x, y + 1, '39272a', 2, 2)
        }
      },
    },
    projected({ x: 107, y: 652 }),
  )
  const trees = woodland(world)
  rocks.forEach(([x, y, w, h], i) =>
    world.place(
      {
        id: 'rock' + i,
        bounds: [-w - 10, -h * 3, 2 * w + 20, h * 5],
        pivot: { x: 0, y: 0 },
        paint: (c) => boulder(c, w, h, i),
      },
      projected({ x, y }),
    ),
  )
  const parked = world.place(
    {
      id: 'parked',
      bounds: [-62, -67, 124, 83],
      pivot: { x: 0, y: 0 },
      paint: motorcycle,
    },
    projected(bike),
  )
  for (const [x, y] of [
    [322, 1644],
    [501, 1160],
    [386, 633],
    [643, 620],
    [311, 461],
  ]) {
    world.place(
      {
        id: 'post' + x,
        bounds: [-19, -47, 40, 53],
        pivot: { x: 0, y: 0 },
        paint: post,
      },
      projected({ x, y }),
    )
  }
  return { trees, parked }
}
