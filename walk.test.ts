import test from 'node:test'
import assert from 'node:assert/strict'
import { Walk } from './src/walk.ts'
import {
  routes,
  pitchArea,
  distance,
  edgeDistance,
  grove,
  start,
  seat,
  pines,
} from './src/trail.ts'

for (let i = 0; i < 3; i++)
  test(
    'both forks, ridge, companion, grove and return to pull-off ' + i,
    () => {
      const paths = routes(i)
      const walk = new Walk()
      let ticks = 0,
        sniffed = false,
        led = false
      function follow(points: number[][]) {
        for (const [x, y] of points) {
          let count = 0
          while (distance(walk.player, { x, y }) > 5) {
            const dx = x - walk.player.x,
              dy = y - walk.player.y
            walk.update(
              1 / 60,
              Math.abs(dx) > 3 ? Math.sign(dx) : 0,
              Math.abs(dy) > 2 ? Math.sign(dy) : 0,
              () => {},
            )
            ticks++
            assert.ok(++count < 600, 'stuck en route to ' + x + ',' + y)
            assert.ok(distance(walk.player, walk.dog) < 180)
            sniffed ||= walk.sniffing
            led ||= walk.dog.y < walk.player.y - 30
          }
        }
      }
      follow([...paths[0], ...paths[1], ...paths[3].slice(1, -1), [254, 267]])
      assert.ok(ticks >= 20 * 60 && ticks <= 40 * 60)
      assert.ok(sniffed && led && distance(walk.player, seat) < 60)
      assert.equal(walk.site, undefined)
      walk.interact()
      walk.sit()
      assert.ok(walk.seated)
      walk.stand()
      follow([[244, 332], [385, 339], ...paths[5].toReversed().slice(1)])
      assert.ok(distance(walk.player, grove) < 6)
      follow([
        ...paths[4].toReversed(),
        ...paths[2].toReversed(),
        ...paths[0].toReversed(),
      ])
      assert.ok(distance(walk.player, start) < 20)
    },
  )

test('steep edge blocks crossing, allows sliding and only warns again after withdrawal', () => {
  const walk = new Walk()
  let calls = 0
  function go(count: number, x: number, y: number) {
    for (let i = 0; i < count; i++) {
      walk.update(1 / 60, x, y, () => calls++)
      assert.ok(edgeDistance(walk.player) > 0 && edgeDistance(walk.dog) > 0)
    }
  }
  go(730, -1, 0)
  assert.equal(calls, 1)
  const before = walk.player.y
  go(150, -1, -1)
  assert.ok(walk.player.y < before - 70)
  assert.equal(calls, 1)
  go(100, 1, 0)
  go(150, -1, 0)
  assert.equal(calls, 2)
})

import {
  offset,
  rises,
  lip,
  projected,
  totalDrop,
  halfWidth,
} from './src/elevation.ts'
import { move, visible } from './src/trail.ts'

test('each flight connects level decks, confines both actors and tracks height in both directions', () => {
  assert.equal(offset(start), totalDrop)
  assert.equal(offset(grove), 0)
  for (const r of rises)
    for (const x of r.stairs)
      for (const radius of [5, 8]) {
        const p = { x, y: r.foot + 12 }
        const lower = offset(p)
        for (const dy of [-1, 1]) {
          for (let i = 0; i < r.foot - r.top + 24; i++) {
            const a = projected(p, true)
            move(p, 0, dy, radius)
            assert.ok((projected(p, true).y - a.y) * dy > 0.99)
            assert.ok(Math.abs(projected(p, true).y - a.y) <= 2.001)
          }
          assert.equal(offset(p), dy < 0 ? lower - r.drop : lower)
        }
        const mid = { x, y: (r.top + r.foot) / 2 }
        for (let j = 0; j < 100; j++) move(mid, 1, 0, radius)
        assert.ok(mid.x <= x + halfWidth - radius)
        const wall = x - 84,
          at = lip(r, wall)
        const above = { x: wall, y: at - 10 },
          below = { x: wall, y: at + 10 }
        assert.ok(!visible(above, below))
        for (let i = 0; i < 45; i++) {
          move(above, 0, 1, radius)
          move(below, 0, -1, radius)
        }
        assert.equal(offset(below) - offset(above), r.drop)
      }
})
test('no prebuilt site or ghost collisions, either choice keeps the same camp after standing', () => {
  for (const site of [grove, { x: 320, y: 230 }]) {
    const walk = new Walk()
    walk.interact()
    assert.equal(walk.site, undefined)
    Object.assign(walk.player, site)
    walk.interact()
    assert.deepEqual(walk.site, site)
    walk.interact()
    assert.ok(walk.seated)
    walk.stand()
    assert.ok(!walk.seated)
    assert.equal(walk.available, undefined)
  }
})
test('both pitches allow placement across the clearing and reject the rim and forest', () => {
  for (const x of [50, 210, 320, 735, 900, 1030]) {
    const walk = new Walk()
    Object.assign(walk.player, { x, y: 230 })
    walk.interact()
    assert.deepEqual(walk.site, { x, y: 230 })
  }
  for (const y of [40, 150, 430, 1200])
    assert.equal(pitchArea({ x: 220, y }), undefined)
  assert.equal(pitchArea({ x: 570, y: 241 }), undefined)
})
test('the shoreline loops can be explored both ways without separating the dog', () => {
  const paths = routes(0)
  const walk = new Walk()
  const [x, y] = paths[6][0]
  Object.assign(walk.player, { x, y })
  Object.assign(walk.dog, { x: x - 38, y: y + 22 })
  const loop = [
    ...paths[6],
    ...paths[7],
    ...paths[7].toReversed(),
    ...paths[6].toReversed(),
  ]
  for (const [x, y] of loop) {
    let count = 0
    while (distance(walk.player, { x, y }) > 6) {
      const a = x - walk.player.x,
        b = y - walk.player.y
      walk.update(
        1 / 60,
        Math.abs(a) > 4 ? Math.sign(a) : 0,
        Math.abs(b) > 2 ? Math.sign(b) : 0,
        () => {},
      )
      assert.ok(++count < 520, 'stuck on shoreline at ' + x + ',' + y)
      assert.ok(distance(walk.player, walk.dog) < 180)
    }
  }
})

import { CampState, finds } from './src/camp.ts'
test('both sites start with a pack and no fuel, allow rest and remain after a forest trip', () => {
  for (const spot of [grove, { x: 240, y: 211 }]) {
    const w = new Walk(),
      s = new CampState()
    Object.assign(w.player, spot)
    for (let i = 1; i <= 4; i++) {
      s.interact(w)
      assert.equal(s.setup, i)
      assert.equal(s.fire, 0)
    }
    s.interact(w)
    assert.equal(s.panel, null)
    s.rest(w)
    assert.equal(w.seated, true)
    w.stand()
    const home = { ...w.player }
    Object.assign(w.player, { x: 278, y: 1467 })
    s.interact(w)
    s.interact(w)
    assert.equal(s.wood, 1)
    Object.assign(w.player, { x: 412, y: 1230 })
    s.interact(w)
    assert.equal(s.acorns, 3)
    Object.assign(w.player, home)
    s.interact(w)
    assert.equal(s.panel, 'fire')
    assert.deepEqual(w.site, spot)
    assert.equal(s.setup, 4)
  }
})

test('mistakes and timeouts keep the bundle, a successful fire uses one and chai survives a walk', () => {
  const w = new Walk(),
    s = new CampState()
  Object.assign(w.player, { x: 278, y: 1467 })
  s.interact(w)
  Object.assign(w.player, { x: 254, y: 267 })
  for (let i = 0; i < 5; i++) s.interact(w)
  s.feed(2)
  assert.ok(s.smokeUntil > s.time)
  assert.equal(s.wood, 1)
  s.feed(0)
  s.update(8)
  assert.equal(s.fire, 0)
  s.feed(0)
  s.feed(2)
  assert.equal(s.fire, 0)
  assert.equal(s.wood, 1)
  s.feed(0)
  s.feed(1)
  s.feed(2)
  assert.equal(s.wood, 0)
  assert.equal(s.panel, null)
  assert.equal(s.fire, 3)
  s.interact(w)
  s.update(3)
  assert.equal(s.kettle, 'heating')
  s.update(1)
  s.interact(w)
  assert.equal(s.kettle, 'poured')
  s.update(2)
  s.interact(w)
  assert.ok(w.seated)
  s.interact(w)
  s.update(0.85)
  assert.ok(s.lift > 0.9)
  w.update(1 / 60, 0, 1, () => {})
  assert.equal(w.seated, false)
  s.update(120)
  assert.equal(s.fire, 3)
  assert.equal(s.kettle, 'poured')
  assert.equal(s.acorns, 0)
})

test('all pickup points can be reached and collected only once', () => {
  for (const [i, p] of finds.entries()) {
    const w = new Walk(),
      s = new CampState()
    Object.assign(w.player, { x: p.x, y: p.y })
    move(w.player, 0, 0, 8)
    assert.equal(s.nearby(w), i)
    s.interact(w)
    assert.ok(s.gathered.has(i))
    assert.notEqual(s.nearby(w), i)
  }
})

import { CampActions } from './src/actions.ts'
test('prop placement, fire and smoke follow hand contact and rapid selections play in order', () => {
  const walk = new Walk(),
    state = new CampState(),
    actions = new CampActions(state, walk)
  Object.assign(walk.player, { x: 278, y: 1467 })
  actions.interact()
  Object.assign(walk.player, { x: 238, y: 196 })
  Object.assign(walk.dog, { x: 198, y: 185 })
  function tick() {
    state.update(1 / 60)
    if (actions.anchor) walk.watchCamp(1 / 60, actions.anchor)
    actions.update(1 / 60)
  }
  function finish() {
    let n = 0
    while (actions.busy) {
      tick()
      assert.ok(n++ < 320)
    }
  }
  for (let stage = 1; stage <= 4; stage++) {
    actions.interact()
    assert.equal(state.setup, stage - 1)
    while (state.setup < stage && actions.busy) tick()
    assert.equal(state.setup, stage)
    assert.ok(actions.reach > 0.95)
    finish()
  }
  assert.deepEqual(walk.site, { x: 238, y: 196 })
  assert.ok(actions.table)
  actions.interact()
  finish()
  assert.equal(state.panel, 'fire')
  assert.equal(actions.knee, 1)
  assert.ok(walk.dog.x > walk.site.x + 50)
  actions.feed(2)
  for (let i = 0; i < 20; i++) tick()
  assert.equal(state.smokeUntil, 0)
  finish()
  assert.ok(state.smokeUntil > state.time)
  assert.equal(state.wood, 1)
  actions.feed(0)
  actions.feed(1)
  actions.feed(2)
  assert.equal(state.fire, 0)
  for (let i = 0; i < 25; i++) tick()
  assert.equal(state.fire, 1)
  assert.ok(actions.reach > 0.95)
  finish()
  assert.equal(state.fire, 3)
  assert.equal(state.wood, 0)
  assert.equal(actions.knee, 0)
  actions.interact()
  finish()
  assert.equal(state.kettle, 'heating')
  state.update(5)
  actions.interact()
  state.update(2)
  actions.interact()
  assert.equal(walk.seated, true)
  walk.stand()
  assert.equal(walk.seated, false)
})

import { midnight, skyAt, startClock, duration } from './src/clock.ts'
import { burn as glitter, shells } from './src/fireworks.ts'

test('India live midnight is absolute and keeps time while a running tab is paused', () => {
  assert.equal(new Date(midnight).toISOString(), '2026-12-31T18:30:00.000Z')
  const start = midnight - 10000
  const live = startClock(start)
  assert.equal(live.mode, 'live')
  assert.equal(skyAt(live, start).seconds, -10)
  assert.equal(skyAt(live, midnight).seconds, 0)
  const again = startClock(midnight + 15000, true)
  assert.equal(skyAt(again, midnight + 15000).seconds, 15)
  assert.equal(skyAt(again, midnight + 89999).finished, false)
  assert.equal(skyAt(again, midnight + 299999).finished, false)
  assert.equal(skyAt(again, midnight + 300000).finished, true)
  assert.equal(skyAt(live, midnight + 7 * 3600000).night, 1)
})
test('local recording blends into night independently of live time', () => {
  const rehearsal = startClock(midnight, false)
  assert.equal(rehearsal.mode, 'rehearsal')
  const sky = (n: number) => skyAt(rehearsal, midnight + n * 1000)
  assert.equal(sky(0).night, 0)
  assert.equal(sky(55).night, 0.5)
  assert.equal(sky(89).night, 1)
  assert.equal(sky(100).seconds, 0)
  assert.equal(startClock(midnight + 103000).target, midnight)
})
test('fireworks include five full minutes, a midnight cluster above each clearing and a quiet ending', () => {
  assert.equal(duration, 300)
  assert.equal(shells[0].at, 0)
  assert.ok(shells.at(-1)!.at > 296)
  for (let t = 0; t < 295; t += 8)
    for (const x of [-170, 310, 708, 1140])
      assert.ok(
        shells.some(
          (s) => s.at >= t && s.at < t + 8 && Math.abs(s.x - x) < 470,
        ),
      )
  for (const x of [242, 900])
    assert.ok(
      shells.some(
        (s) => s.at >= 0 && s.at < 1 && Math.abs(s.x - x) < 105 && s.y < -200,
      ),
    )
  for (const s of shells) {
    assert.ok(s.delay > 1 && s.delay < 2)
    assert.ok(s.at + glitter <= duration)
  }
})

import { point, bluff } from './src/trail.ts'
import { burn, low } from './src/camp.ts'
function walkTo(walk: Walk, points: number[][], limit = 900) {
  for (const [x, y] of points) {
    let count = 0
    while (distance(walk.player, { x, y }) > 6) {
      const a = x - walk.player.x,
        b = y - walk.player.y
      walk.update(
        1 / 60,
        Math.abs(a) > 4 ? Math.sign(a) : 0,
        Math.abs(b) > 2 ? Math.sign(b) : 0,
        () => {},
      )
      assert.ok(++count < limit, 'stuck en route to ' + x + ',' + y)
      assert.ok(distance(walk.player, walk.dog) < 180, 'dog left behind')
    }
  }
}
for (let v = 0; v < 3; v++)
  test(
    'every bend reaches the western point and eastern bluff and loops home ' +
      v,
    () => {
      const paths = routes(v)
      const walk = new Walk()
      const [x, y] = paths[8][0]
      Object.assign(walk.player, { x, y })
      Object.assign(walk.dog, { x: x - 30, y: y + 20 })
      walkTo(walk, [...paths[8], ...paths[9], ...paths[6].slice(3, 4)])
      walkTo(walk, [...paths[6].toReversed().slice(5), ...paths[8].slice(1)])
      assert.ok(distance(walk.player, point) < 7)
      Object.assign(walk.player, { x: 1020, y: 287 })
      Object.assign(walk.dog, { x: 990, y: 300 })
      walkTo(walk, [
        ...paths[10],
        ...paths[11],
        [1077, 145],
        [1136, 233],
        ...paths[10].slice(1),
      ])
      assert.ok(distance(walk.player, bluff) < 7)
    },
  )
test('both outer clearings take a camp across their width and refuse the cliffs', () => {
  for (const [x, y] of [
    [-540, 240],
    [-450, 258],
    [-360, 300],
    [1480, 200],
    [1590, 255],
    [1670, 250],
  ]) {
    assert.ok(pitchArea({ x, y }), x + ',' + y)
    const walk = new Walk()
    Object.assign(walk.player, { x, y })
    walk.interact()
    assert.deepEqual(walk.site, { x, y })
  }
  assert.equal(pitchArea({ x: point.x, y: 90 }), undefined)
  for (const x of [-800, 1900])
    assert.equal(pitchArea({ x, y: 255 }), undefined)
})
test('only the first bundle is on the trail, the hidden ones can be reached on foot', () => {
  const wood = finds.filter((f) => f.kind === 'wood')
  assert.equal(wood.length, 5)
  const all = routes(0).flat()
  const off = (f: { x: number; y: number }) =>
    Math.min(...all.map(([x, y]) => distance(f, { x, y })))
  assert.ok(off(wood[0]) < 60)
  for (const f of wood.slice(1)) assert.ok(off(f) > 140, 'too easy ' + f.x)
  const approaches: [number[], number[][]][] = [
    [
      [412, 1230],
      [
        [560, 1240],
        [640, 1330],
        [760, 1290],
        [830, 1300],
        [868, 1298],
      ],
    ],
    [
      [245, 639],
      [
        [180, 690],
        [100, 690],
        [62, 690],
      ],
    ],
    [
      [-596, 186],
      [
        [-680, 120],
        [-712, 72],
      ],
    ],
    [
      [1690, 170],
      [
        [1790, 160],
        [1880, 124],
      ],
    ],
  ]
  for (const [i, [from, way]] of approaches.entries()) {
    const w = new Walk(),
      s = new CampState()
    Object.assign(w.player, { x: from[0], y: from[1] })
    Object.assign(w.dog, { x: from[0] - 20, y: from[1] + 15 })
    walkTo(w, way)
    assert.equal(s.nearby(w), finds.indexOf(wood[i + 1]), 'cannot gather ' + i)
  }
})
test('wood stays collected even out of sight and a fire burns down unless fed', () => {
  const w = new Walk(),
    s = new CampState()
  Object.assign(w.player, { x: 278, y: 1467 })
  s.interact(w)
  assert.equal(s.wood, 1)
  s.update(900, { x: 100, y: 200 })
  assert.ok(s.gathered.has(0))
  s.interact(w)
  assert.equal(s.wood, 1)
  Object.assign(w.player, finds[6])
  s.interact(w)
  assert.equal(s.wood, 2)
  Object.assign(w.player, { x: 254, y: 267 })
  for (let i = 0; i < 5; i++) s.interact(w)
  s.feed(0)
  s.feed(1)
  s.feed(2)
  assert.equal(s.fire, 3)
  assert.equal(s.wood, 1)
  s.update(burn - low + 1, w.player)
  assert.ok(s.lowFire && s.blaze < 1)
  assert.match(s.hint(w), /Add a log/)
  s.interact(w)
  assert.equal(s.wood, 0)
  assert.ok(!s.lowFire && s.remaining > burn)
  s.update(burn + low, w.player)
  assert.equal(s.fire, 0)
  assert.match(s.notice, /embers/)
  s.update(3.1, w.player)
  assert.match(s.hint(w), /fallen wood/)
  s.interact(w)
  assert.equal(s.panel, null)
})

import { Arrival, beats, ramp, dogHome } from './src/arrival.ts'
import { bike } from './src/trail.ts'
test('the opening ride climbs the ramp, parks, lets the dog and rider down and hands over', () => {
  const a = new Arrival()
  assert.ok(a.waiting && !a.playing)
  a.update(5)
  assert.ok(a.waiting, 'title waits for a gesture')
  for (let i = 1; i < ramp.length; i++) {
    const slope = (ramp[i - 1][1] - ramp[i][1]) / (ramp[i - 1][0] - ramp[i][0])
    assert.ok(slope >= 0 && slope < 0.1, 'side-on bike needs a level road')
  }
  a.begin()
  let lastY = Infinity
  const seen = { idle: false, dogOff: false, riderOff: false, packed: false }
  while (!a.done) {
    a.update(1 / 60)
    const y = a.bikeFeet.y
    assert.ok(y <= lastY + 1e-9, 'bike never rolls back')
    lastY = y
    assert.ok(Math.abs(a.wheel * 15 + a.travelled) < 1e-9, 'tyres never slip')
    seen.idle ||= a.idling
    if (!a.dogOn) seen.dogOff = true
    if (!a.riderOn) seen.riderOff = true
    if (a.packed) seen.packed = true
    assert.ok(a.dog.height >= 0)
  }
  assert.ok(Object.values(seen).every(Boolean), JSON.stringify(seen))
  assert.ok(a.t >= beats.end && a.t < beats.end + 0.02)
  assert.deepEqual(a.bikeFeet, projected(bike))
  assert.equal(a.speed, 0)
  assert.ok(distance(a.rider, start) < 0.01)
  assert.ok(distance(a.dog, dogHome) < 0.01)
  const b = new Arrival()
  b.begin()
  b.update(1)
  b.skip()
  assert.ok(b.done && !b.playing)
})
test('instruments only come out seated, cycle guitar, bansuri, away and play notes', () => {
  const w = new Walk(),
    s = new CampState()
  s.switchInstrument(w)
  assert.equal(s.instrument, null)
  assert.ok(s.notice)
  assert.equal(s.play(0), false)
  Object.assign(w.player, { x: 320, y: 230 })
  s.place(w)
  s.setup = 4
  Object.assign(w.player, { x: 256, y: 250 })
  s.rest(w)
  assert.ok(w.seated)
  s.switchInstrument(w)
  assert.equal(s.instrument, 'guitar')
  assert.match(s.hint(w), /1 – 5/)
  assert.equal(s.play(3), true)
  assert.equal(s.note, 3)
  s.switchInstrument(w)
  assert.equal(s.instrument, 'flute')
  s.switchInstrument(w)
  assert.equal(s.instrument, null)
})

test('every firecracker burns its fuse, performs, sounds and clears away', async () => {
  const { Crackers, box, climb, fuse, show, links, shots } =
    await import('./src/crackers.ts')
  const spot = { x: 320, y: 300 }
  const heard: Record<number, string[]> = {}
  box.forEach((_, kind) => {
    const c = new Crackers()
    c.update(9.9)
    assert.equal(c.light(kind, 10, spot, { x: 1, y: 0 }, -200), '')
    const sounds: string[] = []
    let brightest = 0,
      flash = 0
    for (let t = 10; t < 10 + fuse[kind] + show[kind] + 0.2; t += 1 / 60) {
      for (const s of c.update(t)) sounds.push(s.sound)
      const light = c.lights(t, spot)
      for (const l of light.lamps) {
        assert.ok(Number.isFinite(l.x + l.y + l.r + l.a) && l.a <= 1)
        if (t > 10 + fuse[kind]) brightest = Math.max(brightest, l.a)
      }
      flash = Math.max(flash, ...light.flash)
    }
    heard[kind] = sounds
    assert.ok(brightest > 0.5)
    assert.equal(flash > 0.1, kind === 3 || kind === 5)
    assert.equal(c.live.length, 0)
  })
  const count = (kind: number, s: string) =>
    heard[kind].filter((v) => v === s).length
  assert.equal(count(3, 'boom'), 1)
  // Nothing is heard of the climb, only the burst.
  assert.deepEqual(heard[3], ['boom'])
  assert.deepEqual([...new Set(heard[5])], ['boom'])
  assert.ok(climb >= 2, 'the rocket takes its time before the burst')
  assert.equal(count(4, 'crack'), links)
  assert.equal(count(5, 'boom'), shots)
})

test('firecrackers land on open ground ahead and never beside the tent', async () => {
  const { Crackers } = await import('./src/crackers.ts')
  const { distance } = await import('./src/trail.ts')
  const c = new Crackers()
  const site = { x: 320, y: 230 }
  const tent = { x: site.x - 71, y: site.y - 45 }
  for (let a = 0; a < 6.28; a += 0.2) {
    const at = c.spot(
      { x: 256, y: 266 },
      { x: Math.cos(a), y: Math.sin(a) },
      site,
    )
    if (at) assert.ok(distance(at, tent) > 82 && distance(at, site) > 44)
  }
  assert.match(
    c.light(1, 0, { x: tent.x, y: tent.y }, { x: 0, y: -1 }, -200, site),
    /tent/,
  )
  const open = { x: 320, y: 300 }
  assert.equal(c.light(0, 0, open, { x: 1, y: 0 }, -200), '')
  assert.match(c.light(0, 1, open, { x: 1, y: 0 }, -200), /One sparkler/)
  for (let i = 0; i < 5; i++) c.light(1, 1, open, { x: 1, y: 0 }, -200)
  assert.match(c.light(1, 1, open, { x: 1, y: 0 }, -200), /burn out/)
})

test('the torch follows only the heading', async () => {
  const { Torch } = await import('./src/torch.ts')
  const torch = new Torch()
  assert.equal(torch.on, false)
  torch.toggle()
  assert.equal(torch.on, true)
  for (const [heading, angle] of [
    [{ x: 1, y: 0 }, 0],
    [{ x: 0, y: 1 }, Math.PI / 2],
    [{ x: 0, y: -1 }, -Math.PI / 2],
  ] as const) {
    for (let i = 0; i < 90; i++) torch.update(1 / 60, heading)
    assert.ok(Math.abs(torch.angle - angle) < 0.01)
  }
})

test('every pine towers over the camper and leaves the camps and trails clear', () => {
  for (const [i, [x, y, h]] of pines.entries()) {
    assert.ok(h >= 34 * 5, 'tall')
    for (const [u, v] of pines.slice(i + 1))
      assert.ok(
        Math.hypot(x - u, (y - v) / 0.62) > 34,
        `${x},${y} crowds ${u},${v}`,
      )
  }
})

test('the night deepens only as midnight nears and never brightens again', async () => {
  const { skyAt, midnight } = await import('./src/clock.ts')
  for (const mode of ['rehearsal', 'live'] as const) {
    const clock = { mode, target: midnight }
    const step = mode === 'live' ? 60 : 1
    let last = 0
    for (let s = -400 * step; s < 200; s += step) {
      const { deep, night } = skyAt(clock, midnight + s * 1000)
      assert.ok(deep >= last - 1e-9 && deep <= night + 1e-9)
      last = deep
    }
    assert.equal(skyAt(clock, midnight).deep, 1)
  }
})

import { isShortcut, shortcuts, stageTake } from './src/capture.ts'
import { Evening } from './src/clock.ts'
import { Crackers, climb, fuse, lag } from './src/crackers.ts'
import { Torch } from './src/torch.ts'

test('capture keys are opt-in and do not consume gameplay controls', () => {
  for (const code of shortcuts) {
    assert.equal(isShortcut(code, false), false)
    assert.equal(isShortcut(code, true), true)
  }
  for (const code of ['KeyF', 'KeyG', 'Digit1', 'Escape', 'F6'])
    assert.equal(isShortcut(code, true), false)
})
function take() {
  const state = new CampState(),
    walk = new Walk()
  const evening = Object.create(Evening.prototype) as Evening
  return {
    walk,
    state,
    evening,
    arrival: new Arrival(),
    actions: new CampActions(state, walk),
    torch: new Torch(),
    crackers: new Crackers(),
  }
}
test('take changes keep actor references and discard stale gear, jobs and timers', () => {
  const t = take()
  const { walk: w, actions: a, state: s } = t,
    player = w.player
  Object.assign(player, { x: 240, y: 199 })
  a.interact()
  assert.ok(a.busy)
  stageTake('F3', t)
  assert.equal(a.busy, false)
  assert.equal(w.player, player)
  assert.equal(pitchArea(w.site!), 'open meadow')
  assert.equal(s.remaining, burn)
  assert.equal(s.kettle, 'poured')
  assert.ok(w.seated && t.arrival.done)
  s.switchInstrument(w)
  t.torch.toggle()
  stageTake('F4', t)
  assert.ok(t.evening.sky.seconds >= -10 && t.evening.sky.seconds < -9)
  assert.ok(w.seated && t.torch.on && s.instrument === 'guitar')
  stageTake('F5', t)
  assert.ok(t.evening.dawn?.done && w.seated && !s.instrument)
  stageTake('F2', t)
  assert.ok(!t.evening.morning && !t.torch.on && !w.site && !w.seated)
  assert.equal(s.fire, 0)
  assert.equal(s.setup, 0)
  assert.equal(w.player.y, 1616)
  stageTake('F1', t)
  assert.ok(t.arrival.playing)
  t.arrival.update(beats.end)
  assert.ok(t.arrival.done)
})
test('F4 from title stages one seated take and never replaces an active pitch', () => {
  const t = take()
  stageTake('F4', t)
  assert.ok(t.walk.seated)
  const site = t.walk.site
  t.walk.stand()
  t.state.panel = 'bag'
  assert.equal(stageTake('F4', t), false)
  assert.equal(t.walk.site, site)
  assert.equal(t.walk.seated, false)
  assert.equal(t.state.panel, 'bag')
})
test('fetch has an arc, pickup and return, and can be played again', () => {
  const w = new Walk()
  Object.assign(w.player, { x: 280, y: 286, heading: { x: 1, y: 0 } })
  Object.assign(w.dog, { x: 254, y: 270 })
  let calls = 0
  for (let turn = 1; turn <= 2; turn++) {
    assert.ok(w.toss())
    assert.ok(!w.toss())
    let height = 0,
      carrying = false
    for (let i = 0; i < 240 && w.fetch; i++) {
      w.update(1 / 60, 0, 0, () => calls++)
      height = Math.max(height, w.ball?.height || 0)
      carrying ||= !!w.fetch?.returning
    }
    assert.ok(height > 46 && carrying)
    assert.equal(calls, turn)
    assert.equal(w.fetch, null)
    assert.ok(distance(w.player, w.dog) < 33)
  }
})
test('both recipes cost ingredients, pause without heat and cannot be duplicated', () => {
  const w = new Walk(),
    s = new CampState()
  Object.assign(w.player, { x: 320, y: 230 })
  w.interact()
  s.setup = 4
  s.fire = 3
  s.burnUntil = 600
  for (const kind of [0, 1]) {
    s.kitchen(w)
    const a = new CampActions(s, w)
    a.cook(kind)
    assert.equal(s.meal, null)
    if (kind === 0) s.berries = 1
    else s.mushrooms = 1
    s.kitchen(w)
    a.cook(kind)
    for (let i = 0; i < 100; i++) a.update(1 / 60)
    assert.equal(s.meal, kind)
    assert.equal(s.berries + s.mushrooms, 0)
    s.fire = 0
    s.update(10)
    assert.equal(s.cooking, 6)
    s.fire = 3
    s.update(6)
    s.kitchen(w)
    assert.equal(s.meal, null)
    assert.ok(!s.canCook(kind))
  }
})
test('a planted rocket waits for hand contact and cannot be lit remotely', () => {
  const b = new Crackers(),
    p = { x: 310, y: 270 },
    d = { x: 1, y: 0 }
  b.planted = b.placeRocket(p, d)!
  assert.ok(b.planted)
  assert.deepEqual(b.update(90), [])
  assert.ok(b.light(3, 90, { x: 580, y: 270 }, d, -180))
  assert.equal(b.live.length, 0)
  assert.equal(b.light(3, 91, p, d, -180), '')
  assert.equal(b.planted, null)
  assert.equal(b.live.length, 1)
  const heard = (t: number) => b.update(t).map((v) => v.sound)
  const burst = 91 + fuse[3] + climb + lag
  assert.ok(!heard(burst - 0.1).includes('boom'), 'silent until it opens')
  assert.ok(heard(burst + 0.2).includes('boom'))
})
test('the dismount stays beside the seat and rounds the wheel before turning', () => {
  const a = new Arrival()
  a.t = beats.dismount
  assert.ok(Math.abs(a.rider.x - bike.x) < 10)
  assert.ok(a.rider.y > bike.y + 10)
  let prev = a.rider
  for (; a.t <= beats.end; a.t += 1 / 60) {
    assert.ok(distance(prev, a.rider) < 5)
    if (a.rider.x > bike.x - 48) assert.ok(a.rider.y > bike.y + 10)
    prev = a.rider
  }
})
test('fresh regular evening joins live time, capture stays independent', () => {
  for (const now of [
    midnight - 86400000,
    midnight,
    midnight + 299999,
    midnight + 86400000,
  ]) {
    assert.equal(startClock(now).target, midnight)
    assert.equal(startClock(now, false).mode, 'rehearsal')
  }
})
import { entryClock } from './src/clock.ts'
import { GuitarGuide, chords, length, song } from './src/guitar.ts'
import { fireworks, skyFlash } from './src/fireworks.ts'
test('a late arrival always gets five minutes, earlier arrivals start at midnight IST', () => {
  for (const offset of [-3600, -2, 0, 15, 304, 1200]) {
    const entered = midnight + 1000 * offset
    const clock = entryClock(entered)
    const t = Math.max(entered, midnight)
    assert.equal(skyAt(clock, t).seconds, 0)
    assert.equal(skyAt(clock, t + 299999).finished, false)
    assert.equal(skyAt(clock, t + 300000).finished, true)
  }
})
test('no automated fireworks, ascent trails or flashes before midnight', () => {
  for (const seconds of [-10, -1, -0.001, 300, 310]) {
    fireworks(
      {
        save() {
          assert.fail('outside show')
        },
      } as unknown as CanvasRenderingContext2D,
      seconds,
    )
    assert.deepEqual(skyFlash(seconds), [0, 0, 0])
  }
})
test('the guitar follows the song from the verse through the title lines', () => {
  const g = new GuitarGuide()
  assert.equal(g.strum('KeyW'), undefined)
  assert.equal(g.strum('KeyL')?.name, 'D')
  assert.equal(g.step, 0, 'a wrong chord sounds but keeps the place')
  const played: string[] = []
  for (let i = 0; i < length; i++) {
    const c = chords[g.next]
    assert.equal(g.place.part, song[i < 12 ? 0 : 1])
    assert.equal(g.strum('Key' + c.key), c)
    // Strumming on the same chord never runs ahead.
    const { step } = g
    g.strum('Key' + c.key)
    assert.equal(g.step, step)
    played.push(c.name)
  }
  assert.equal(
    played.join(' '),
    'Am7 G '.repeat(6) + 'Am7 D G B7 '.repeat(4).trim(),
  )
  assert.equal(g.step, 0)
  assert.equal(g.rounds, 1)
})
test('chord shapes are the usual fingerings, sounding three frets up', () => {
  const sounding = chords.map((c) =>
    c.strings.filter((n) => n !== null).map((n) => n % 12),
  )
  const names = [
    [0, 3, 7, 10], // Cm7
    [10, 2, 5], // B flat
    [5, 9, 0], // F
    [2, 6, 9, 0], // D7
  ]
  sounding.forEach((notes, i) =>
    assert.deepEqual(
      [...new Set(notes)].sort(),
      [...names[i]].sort(),
      chords[i].name,
    ),
  )
})
