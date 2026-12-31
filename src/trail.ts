import { constrain, totalDrop } from './elevation.ts'
import { groundScale, type Point } from './world.ts'

export const bounds = {
  x: -1100,
  y: -320,
  width: 3300,
  height: 2450 + totalDrop,
}
export const start = { x: 401, y: 1700 }
export const grove = { x: 900, y: 242 }
export const seat = { x: 254, y: 244 }
export const bike = { x: 477, y: 1740 }
// Two further clearings on the outer promontories of the summit.
export const point = { x: -450, y: 258 }
export const bluff = { x: 1590, y: 255 }
export const rim = (x: number) =>
  26 + 14 * Math.sin(x / 83) + 9 * Math.cos(x / 39)
// Widen only the summit. The bank rejoins the existing stair landings.
const shelf = (y: number) => {
  const t = Math.min(1, Math.max(0, (500 - y) / 215))
  return t * t * (3 - 2 * t)
}
// The outer promontories reach further over the lake above the first ledge.
const lobe = (y: number) => {
  const t = Math.min(1, Math.max(0, (470 - y) / 140))
  return t * t * (3 - 2 * t)
}
export const west = (y: number) =>
  -14 -
  255 * shelf(y) -
  560 * lobe(y) +
  44 * Math.sin(y / 192) +
  24 * Math.sin(y / 74)
export const east = (y: number) =>
  946 +
  375 * shelf(y) +
  585 * lobe(y) +
  42 * Math.cos(y / 126) +
  26 * Math.sin(y / 51)
export const bottom = (x: number) => 1852 + 22 * Math.cos(x / 71)
export const distance = (a: Point, b: Point) =>
  Math.hypot(a.x - b.x, (a.y - b.y) / groundScale)

// Choose bends once per visit. Every route shares the real landings
// and feeds both the ground painter and the wind.
export function routes(variant: number | null) {
  const bend = (a: number[][], b: number[][], c: number[][]) =>
    [a, b, c][variant ?? Math.floor(Math.random() * 3)]
  return [
    [
      [403, 1710],
      [278, 1610],
      [278, 1584],
      [278, 1500],
      [278, 1470],
      ...bend(
        [
          [207, 1426],
          [234, 1366],
          [342, 1295],
        ],
        [
          [357, 1424],
          [386, 1380],
          [348, 1312],
        ],
        [
          [261, 1430],
          [175, 1361],
          [269, 1291],
          [370, 1303],
        ],
      ),
      [412, 1230],
      [445, 1144],
    ],
    [
      [445, 1144],
      ...bend(
        [
          [348, 1106],
          [321, 1059],
          [238, 1034],
        ],
        [
          [389, 1092],
          [283, 1067],
          [188, 1011],
        ],
        [
          [322, 1091],
          [317, 1028],
          [231, 994],
        ],
      ),
      [183, 951],
      [183, 922],
      [183, 824],
      [183, 790],
      [245, 734],
      [343, 656],
    ],
    [
      [445, 1144],
      ...bend(
        [
          [562, 1102],
          [624, 1065],
          [614, 1012],
        ],
        [
          [485, 1116],
          [593, 1077],
          [696, 1060],
        ],
        [
          [574, 1133],
          [687, 1084],
          [659, 1022],
        ],
      ),
      [680, 958],
      [680, 922],
      [680, 824],
      [680, 795],
      [591, 752],
      [470, 722],
      [343, 656],
    ],
    [
      [343, 656],
      [245, 639],
      [245, 612],
      [245, 500],
      [245, 469],
      ...bend(
        [
          [151, 418],
          [90, 363],
          [148, 301],
        ],
        [
          [294, 418],
          [245, 363],
          [164, 342],
        ],
        [
          [110, 425],
          [35, 379],
          [65, 304],
          [208, 318],
        ],
      ),
      [260, 295],
      [316, 248],
    ],
    [
      [343, 656],
      [485, 666],
      [554, 640],
      [554, 612],
      [554, 500],
      [554, 460],
      ...bend(
        [
          [625, 414],
          [787, 399],
          [865, 336],
        ],
        [
          [714, 441],
          [813, 401],
          [797, 320],
        ],
        [
          [602, 395],
          [737, 358],
          [874, 384],
          [950, 319],
        ],
      ),
      [grove.x, grove.y],
    ],
    [
      [grove.x, grove.y],
      [756, 248],
      [689, 306],
      [555, 346],
      [478, 307],
      [399, 286],
      [316, 248],
    ],
    // A faint lakeside trail winds around the high pine island.
    [
      [316, 248],
      [150, 224],
      [8, 232],
      [-84, 170],
      [29, 99],
      [235, 131],
      [435, 95],
      [603, 104],
      [703, 163],
      [grove.x, grove.y],
    ],
    [
      [grove.x, grove.y],
      [1020, 287],
      [1136, 233],
      [1077, 145],
      [901, 104],
      [703, 163],
    ],
    // West along the shore to the western point.
    [
      [8, 232],
      ...bend(
        [
          [-110, 292],
          [-262, 322],
        ],
        [
          [-96, 250],
          [-230, 236],
          [-318, 300],
        ],
        [
          [-138, 332],
          [-300, 352],
        ],
      ),
      [-392, 296],
      [point.x, point.y],
    ],
    [
      [point.x, point.y],
      [-596, 186],
      [-520, 96],
      [-330, 92],
      [-196, 132],
      [-84, 170],
    ],
    // East from the grove, past the pine stand, to the eastern bluff.
    [
      [1020, 287],
      ...bend(
        [
          [1138, 356],
          [1316, 362],
        ],
        [
          [1130, 300],
          [1290, 296],
          [1372, 344],
        ],
        [
          [1100, 380],
          [1260, 410],
          [1400, 380],
        ],
      ),
      [1470, 318],
      [bluff.x, bluff.y],
    ],
    [
      [bluff.x, bluff.y],
      [1690, 170],
      [1560, 98],
      [1390, 90],
      [1300, 150],
      [1136, 233],
    ],
  ]
}
export const paths = routes(typeof window === 'undefined' ? 0 : null)
const stand = [
  [414, 995, 138],
  [478, 955, 162],
  [366, 903, 118],
  [510, 850, 127],
  [424, 782, 165],
  [1212, 284, 148],
  [1044, 398, 166],
  [941, 456, 119],
  [808, 577, 131],
  [731, 609, 104],
  [93, 1330, 133],
  [770, 1392, 127],
  [815, 1442, 158],
  [858, 1512, 114],
  [31, 1842, 120],
  [167, 1705, 205],
  [82, 1652, 218],
  [49, 1774, 160],
  [146, 1836, 199],
  [770, 1702, 164],
  [872, 1686, 228],
  [713, 1663, 197],
  [574, 1596, 158],
  [72, 1480, 174],
  [139, 1400, 222],
  [407, 1460, 161],
  [501, 1398, 222],
  [587, 1477, 170],
  [682, 1389, 186],
  [320, 1359, 138],
  [933, 1020, 146],
  [48, 616, 115],
  [88, 1127, 157],
  [166, 1193, 205],
  [211, 1165, 132],
  [192, 1279, 207],
  [56, 1228, 220],
  [51, 1060, 183],
  [260, 1117, 173],
  [289, 1183, 205],
  [126, 1012, 185],
  [676, 1194, 220],
  [775, 1138, 203],
  [850, 1183, 195],
  [902, 1110, 180],
  [781, 1252, 221],
  [620, 1274, 181],
  [463, 1323, 174],
  [530, 1293, 209],
  [548, 1210, 170],
  [725, 1312, 195],
  [800, 1361, 213],
  [304, 935, 158],
  [383, 1024, 189],
  [512, 985, 178],
  [478, 1057, 160],
  [576, 908, 204],
  [795, 917, 190],
  [870, 948, 211],
  [828, 1038, 156],
  [751, 1017, 167],
  [847, 831, 170],
  [20, 742, 124],
  [327, 779, 150],
  [786, 696, 146],
  [713, 753, 151],
  [908, 714, 200],
  [1213, 153, 145],
  [1260, 220, 184],
  [508, 110, 117],
  [1213, 316, 199],
  [529, 252, 172],
  [521, 161, 142],
  [498, 203, 145],
  [645, 78, 121],
  [1100, 84, 134],
  [1230, 126, 179],
  [-171, 280, 154],
  [-172, 187, 112],
  // Western point
  [-736, 74, 150],
  [-598, 58, 132],
  [-786, 300, 194],
  [-262, 424, 172],
  [-148, 362, 141],
  [-372, 444, 188],
  // Eastern bluff
  [1250, 62, 130],
  [1930, 120, 140],
  [1290, 384, 171],
  [1302, 432, 196],
  [1452, 436, 160],
]
// Painted height above the root. Even the young pines stand five campers tall,
// and those on the open summit stay lower so the peaks remain in view.
export const pines = stand.map(([x, y, h]) => [
  x,
  y,
  Math.round(y < 480 ? 122 + h * 0.72 : 150 + h * 0.98),
])
type Rock = [number, number, number, number]
export const rocks: Rock[] = [
  [217, 1612, 18, 10],
  [209, 1321, 28, 16],
  [623, 1190, 24, 11],
  [112, 1005, 27, 16],
  [414, 883, 46, 24],
  [523, 913, 31, 17],
  [422, 757, 24, 14],
  [795, 782, 29, 13],
  [512, 472, 27, 13],
  [474, 440, 16, 10],
  [111, 531, 23, 12],
  [888, 632, 19, 11],
  [621, 1656, 23, 14],
  [533, 1594, 13, 8],
  [697, 1364, 24, 12],
  [-770, 196, 24, 14],
  [1872, 204, 22, 12],
  [-318, 400, 21, 11],
]
// Ellipses are footprints in projected world pixels. Reduce each step
// to the tangent when it would enter a trunk, boulder or piece of gear.
export const spring = { x: 14, y: 824 }
const solids: Rock[] = [
  [spring.x + 9, spring.y - 7, 51, 49],
  [spring.x - 8, spring.y + 43, 71, 39],
  [107, 652, 49, 9],
  ...rocks,
  ...pines.map(([x, y]) => [x, y, 11, 7] as Rock),
  [bike.x, bike.y - 5, 46, 12],
]
export function campSolids(site: Point): Rock[] {
  return (
    [
      [320, 230, 29, 17],
      [220, 148, 66, 21],
      [seat.x, seat.y - 5, 17, 9],
      [383, 181, 27, 10],
      [435, 191, 5, 3],
      [443, 267, 22, 12],
      [220, 240, 10, 6],
    ] as Rock[]
  ).map(([x, y, w, h]) => [x + site.x - 320, y + site.y - 230, w, h])
}
// Keep the whole camp footprint on level ground, including the tent
// behind the rider and the log stack on the right.
export function pitchArea(p: Point) {
  if (p.y < 169 || p.y > 362) return
  const meadow = Math.hypot((p.x - 196) / 243, (p.y - 251) / 123) <= 1
  const shelter = Math.hypot((p.x - grove.x) / 201, (p.y - 253) / 119) <= 1
  const western = Math.hypot((p.x - point.x) / 175, (p.y - point.y) / 105) <= 1
  const eastern = Math.hypot((p.x - bluff.x) / 175, (p.y - bluff.y) / 105) <= 1
  if (!meadow && !shelter && !western && !eastern) return
  if (p.x - 191 <= west(p.y - 80) + 8 || p.x + 157 >= east(p.y + 40) - 8) return
  for (const [x, y, w, h] of solids) {
    if (
      x + w > p.x - 190 &&
      x - w < p.x + 155 &&
      y + h > p.y - 127 &&
      y - h < p.y + 68
    )
      return
  }
  if (western) return 'western point'
  if (eastern) return 'eastern bluff'
  return shelter ? 'sheltered grove' : 'open meadow'
}
export function edgeDistance(p: Point) {
  return Math.min(
    p.x - west(p.y),
    east(p.y) - p.x,
    (p.y - rim(p.x)) / groundScale,
    (bottom(p.x) - p.y) / groundScale,
  )
}
export function move(
  p: Point,
  dx: number,
  dy: number,
  radius: number,
  gear: Rock[] = [],
) {
  let x = p.x + dx,
    y = p.y + dy
  for (let i = 0; i < solids.length + gear.length; i++) {
    const [cx, cy, w, h] =
      i < solids.length ? solids[i] : gear[i - solids.length]
    const a = w + radius,
      b = h + radius * groundScale
    if (Math.abs(x - cx) >= a || Math.abs(y - cy) >= b) continue
    const d = Math.hypot((x - cx) / a, (y - cy) / b)
    if (d < 1 && d > 0) {
      x = cx + (x - cx) / d
      y = cy + (y - cy) / d
    }
  }
  x = Math.max(west(y) + radius, Math.min(east(y) - radius, x))
  y = Math.max(
    rim(x) + radius * groundScale,
    Math.min(bottom(x) - radius * groundScale, y),
  )
  Object.assign(p, constrain(p, { x, y }, radius))
}
export function visible(a: Point, b: Point, gear: Rock[] = []) {
  const steps = Math.ceil(distance(a, b) / 6)
  let prev = a
  for (let i = 1; i <= steps; i++) {
    const x = a.x + ((b.x - a.x) * i) / steps,
      y = a.y + ((b.y - a.y) * i) / steps
    const q = { x, y }
    move(q, 0, 0, 5, gear)
    constrain(prev, q, 5)
    prev = q
    if (Math.abs(q.x - x) + Math.abs(q.y - y) > 0.01) return false
  }
  return true
}
