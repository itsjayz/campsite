import test from 'node:test'
import assert from 'node:assert/strict'
import { CampState, burn } from './src/camp.ts'
import { CampActions } from './src/actions.ts'
import { Walk } from './src/walk.ts'
import { Evening } from './src/clock.ts'
import { burn as glitter, lift, fireworks, shells, skyFlash } from './src/fireworks.ts'
import { rise, sunUp, sunriseAt, type Dawn } from './src/sunrise.ts'

function camp(setup = 4) {
  const w = new Walk(),
    s = new CampState()
  Object.assign(w.player, { x: 320, y: 204 })
  w.interact()
  s.setup = setup
  w.syncGear(setup, false)
  const a = new CampActions(s, w)
  const run = (seconds: number, bark = () => {}) => {
    for (let i = 0; i < seconds * 60; i++) {
      const dt = 1 / 60
      s.update(dt)
      w.greet(dt, bark)
      if (!a.busy) w.update(dt, 0, 0, bark)
      a.update(dt)
    }
  }
  return { w, s, a, run }
}

test('the dog stretches, barks at the sun once and goes back to its day', () => {
  for (const rest of ['walking', 'seated']) {
    const { w, run } = camp()
    w.seated = rest === 'seated'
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
