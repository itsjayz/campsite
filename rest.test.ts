import test from 'node:test'
import assert from 'node:assert/strict'
import { CampState, burn } from './src/camp.ts'
import { CampActions } from './src/actions.ts'
import { Walk } from './src/walk.ts'
import { offer } from './src/touch.ts'
import { distance } from './src/trail.ts'
import { Evening, entryClock, lastShow, midnight, skyAt } from './src/clock.ts'
import { burn as glitter, lift, fireworks, shells, skyFlash } from './src/fireworks.ts'
import { rise, sunUp, sunriseAt, type Dawn } from './src/sunrise.ts'

const idle = { busy: false, nearRocket: false, torch: false }
function camp(setup = 4, dark = true) {
  const w = new Walk(),
    s = new CampState()
  Object.assign(w.player, { x: 320, y: 204 })
  w.interact()
  s.setup = setup
  s.dark = dark
  w.syncGear(setup, false)
  const a = new CampActions(s, w)
  const run = (seconds: number, bark = () => {}) => {
    for (let i = 0; i < seconds * 60; i++) {
      const dt = 1 / 60
      s.update(dt)
      w.greet(dt, bark)
      w.guardTent(dt)
      if (!w.asleep && !a.busy) w.update(dt, 0, 0, bark)
      a.update(dt)
    }
  }
  return { w, s, a, run }
}

test('the camper walks to the tent, sleeps behind a closed door and wakes', () => {
  const { w, s, a, run } = camp()
  assert.equal(s.door(w), 0)
  a.sleep()
  assert.ok(a.busy && !w.asleep, 'walks there first')
  run(3)
  assert.ok(w.asleep && w.settled && !w.seated)
  assert.equal(s.door(w), 1)
  assert.equal(s.lampOut, 0)
  run(12)
  assert.equal(s.lampOut, 1)
  const bed = { ...w.player }
  w.update(1, 1, 1, () => {})
  assert.equal(distance(w.player, bed), 0, 'nobody walks in their sleep')
  s.interact(w)
  assert.ok(!w.asleep)
  run(1)
  assert.equal(s.door(w), 0)
  // The way out is clear.
  const from = { ...w.player }
  for (let i = 0; i < 60; i++) w.update(1 / 60, 0, 1, () => {})
  assert.ok(distance(w.player, from) > 40)
})

test('sleep needs the dark, the bedding and the camp', () => {
  for (const c of [camp(4, false), camp(2), camp(1)]) {
    c.a.sleep()
    c.run(3)
    assert.ok(!c.w.asleep)
    assert.ok(!offer(c.s, c.w, idle).near.some((x) => x.code === 'KeyZ'))
  }
  const far = camp()
  Object.assign(far.w.player, { x: 320, y: 700 })
  far.a.sleep()
  assert.ok(!far.a.busy)
  assert.match(far.s.notice, /back at camp/)
  const bare = camp(3)
  bare.a.sleep()
  bare.run(3)
  assert.ok(bare.w.asleep, 'bedding is enough')
})

test('sleeping from the chair works, and chores stop while asleep', () => {
  const { w, s, a, run } = camp()
  s.fire = 3
  s.burnUntil = s.time + burn
  s.kettle = 'poured'
  s.time = 20
  s.rest(w)
  assert.ok(w.seated)
  assert.ok(offer(s, w, idle).seat.some((x) => x.code === 'KeyZ'))
  a.sleep()
  run(3)
  assert.ok(w.asleep)
  s.kitchen(w)
  s.rest(w)
  assert.equal(s.panel, null)
  assert.ok(!w.seated)
  assert.equal(w.toss(), false)
  const o = offer(s, w, idle)
  assert.deepEqual([o.main, o.near.length, o.tools.length], [null, 0, 0])
  assert.deepEqual(
    o.seat.map((x) => x.label),
    ['Wake'],
  )
})

test('the dog settles beside the tent door from anywhere at camp', () => {
  for (const [x, y] of [
    [63, 26],
    [-60, 60],
    [90, -20],
    [0, 70],
  ]) {
    const { w, a, run } = camp()
    Object.assign(w.dog, { x: w.site!.x + x, y: w.site!.y + y })
    a.sleep()
    run(8)
    assert.ok(w.asleep && w.curled)
    assert.ok(
      distance(w.dog, { x: w.site!.x - 20, y: w.site!.y - 45 }) < 60,
      `${x},${y} ends ${w.dog.x - w.site!.x},${w.dog.y - w.site!.y}`,
    )
  }
})

test('the dog stretches, barks at the sun once and goes back to its day', () => {
  for (const rest of ['walking', 'asleep']) {
    const { w, a, run } = camp()
    if (rest === 'asleep') {
      a.sleep()
      run(8)
    }
    let barks = 0
    assert.ok(w.greetSun(1))
    assert.equal(w.greetSun(1), false)
    run(1)
    assert.equal(w.stretch, 1)
    assert.equal(barks, 0)
    run(4, () => barks++)
    assert.equal(barks, 1, rest)
    assert.equal(w.greeting, null)
    assert.equal(w.stretch, 0)
    run(1)
    assert.equal(w.barking, 0)
  }
})

test('morning brings one fresh pot of chai', () => {
  const { w, s } = camp()
  s.fire = 3
  s.time = 20
  s.burnUntil = s.time + burn
  s.kettle = 'poured'
  s.settleFire(1)
  s.freshen(w)
  assert.equal(s.kettle, 'poured', 'not over cold ashes')
  s.fire = 3
  s.burnUntil = s.time + burn
  s.rest(w)
  s.freshen(w)
  assert.equal(s.kettle, 'poured', 'never from a cup in hand')
  w.stand()
  s.freshen(w)
  assert.equal(s.kettle, 'packed')
  assert.match(s.hint(w), /morning chai/)
  s.kettle = 'poured'
  s.freshen(w)
  assert.equal(s.kettle, 'poured')
})

test('the campfire dies down with the sunrise and comes back with the night', () => {
  const { w, s } = camp()
  s.time = 20
  s.fire = 3
  s.burnUntil = s.time + 200
  let last = s.blaze
  for (let t = 0; t <= rise; t += 0.1) {
    s.settleFire(sunriseAt(t).embers)
    if (s.fire !== 3) break
    assert.ok(s.blaze <= last && last - s.blaze < 0.02, 'fades evenly')
    last = s.blaze
  }
  assert.equal(s.fire, 0)
  assert.ok(last < 0.1, 'only coals are left when it goes out')
  assert.equal(s.hint(w), 'R  ·  Rest', 'no nagging for wood by day')
  // A new fire in the morning is the camper's choice.
  s.fire = 3
  s.burnUntil = s.time + burn
  s.settleFire(1)
  assert.equal(s.fire, 3)
  assert.equal(s.blaze, 1)
  s.fire = 0
  s.nightfall()
  assert.equal(s.fire, 3)
  assert.ok(Math.abs(s.remaining - 200) < 1)
  // A pot on the flame is finished first.
  s.kettle = 'heating'
  s.settleFire(1)
  assert.equal(s.fire, 3)
  s.kettle = 'poured'
  s.settleFire(1)
  assert.equal(s.fire, 0)
})

test('light only ever grows through the sunrise, without a jump', () => {
  const start = sunriseAt(0)
  assert.deepEqual(
    [start.night, start.deep, start.stars, start.glow, start.sun, start.warm],
    [1, 1, 1, 0, 0, 0],
  )
  let last: Dawn = start
  for (let t = 0; t <= rise + 5; t += 0.1) {
    const d = sunriseAt(t)
    for (const k of ['night', 'deep', 'stars'] as const)
      assert.ok(d[k] <= last[k] && last[k] - d[k] < 0.02, k + t)
    for (const k of ['glow', 'day', 'peaks', 'sun', 'warm', 'embers'] as const)
      assert.ok(d[k] >= last[k] && d[k] - last[k] < 0.02, k + t)
    last = d
  }
  assert.ok(last.done && last.night === 0 && last.day === 1 && last.warm === 1)
  assert.ok(sunriseAt(sunUp).peaks > 0.9, 'summits are lit before the disc')
  assert.ok(sunriseAt(30, 0.4).night <= 0.4, 'dusk never darkens first')
})

test('the button moves between night and sunrise and back', () => {
  const evening = Object.create(Evening.prototype) as Evening
  evening.rehearse(-400)
  assert.equal(evening.sky.night, 1)
  evening.sunrise()
  assert.ok(evening.dawn && evening.sky.night === 1)
  evening.sunrise(rise + 1)
  assert.equal(evening.sky.night, 0)
  assert.equal(evening.label, 'New Year morning')
  evening.nightfall()
  assert.equal(evening.dawn, null)
  assert.equal(evening.sky.night, 1)
  evening.rehearse(100, true)
  assert.ok(evening.dawn!.done)
  evening.rehearse(100)
  assert.equal(evening.dawn, null)
})

test('sunrise lets shells in the air finish and launches no more', () => {
  const at = 60
  const later = shells.filter((s) => s.at > at + 1.35)
  assert.ok(later.length > 50)
  const untouchable = {
    save() {},
    restore() {},
    getTransform() {
      assert.fail('a shell opened after the sunrise began')
    },
  } as unknown as CanvasRenderingContext2D
  for (let t = at + lift + glitter + 0.01; t < 300; t += 0.5) {
    fireworks(untouchable, t, -Infinity, Infinity, at)
    assert.deepEqual(skyFlash(t, at), [0, 0, 0])
  }
  assert.notDeepEqual(skyFlash(at + 0.4, at), [0, 0, 0])
})

test('late fireworks stop at 5:30 in the morning IST', () => {
  assert.equal(entryClock(lastShow - 1000).target, lastShow - 1000)
  const late = entryClock(lastShow)
  assert.equal(late.target, midnight)
  assert.ok(skyAt(late, lastShow).finished)
})
