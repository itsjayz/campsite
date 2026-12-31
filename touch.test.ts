import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { CampState, burn, finds } from './src/camp.ts'
import { Walk } from './src/walk.ts'
import { offer, plain, thumb, unturn } from './src/touch.ts'

const idle = { busy: false, nearRocket: false, torch: false }
const codes = (acts: { code: string }[]) => acts.map((a) => a.code)
// Key names in any of the forms the hints use.
const key =
  /(^|[·/\u3000]\s*|\s{3,})(?:[A-Z]|Esc|\d(?: – \d)?)\s+(?:·|for |to )|\bEsc\b|\b[EK] to |G repeats|Play [JKLU] for/
const clean = (text: string) => {
  const out = plain(text)
  assert.doesNotMatch(out, key, text)
  assert.doesNotMatch(out, /^\s*·|·\s*$|·\s*·/, text)
  return out
}
function camp(setup = 4) {
  const w = new Walk(),
    s = new CampState()
  s.arrivedAt = -100
  Object.assign(w.player, { x: 320, y: 204 })
  w.interact()
  s.setup = setup
  w.syncGear(setup, false)
  return { w, s }
}
function lit() {
  const c = camp()
  c.s.fire = 3
  c.s.burnUntil = c.s.time + burn
  return c
}

test('trail offers the nearest find, and tools stay put with nothing near', () => {
  const w = new Walk(),
    s = new CampState()
  s.arrivedAt = -100
  let o = offer(s, w, idle)
  assert.equal(o.main, null)
  assert.deepEqual(codes(o.tools), ['KeyT', 'KeyP', 'KeyC'])
  for (const [i, p] of finds.entries()) {
    s.gathered.clear()
    Object.assign(w.player, { x: p.x, y: p.y })
    o = offer(s, w, idle)
    assert.equal(o.main?.code, 'KeyE')
    const kind = finds[s.nearby(w)].kind
    assert.equal(o.main?.label, kind === 'wood' ? 'Gather' : 'Pick', String(i))
    clean(s.hint(w))
  }
})

test('setup, fire, chai and meals each choose the matching button', () => {
  const w0 = new Walk(),
    s0 = new CampState()
  Object.assign(w0.player, { x: 320, y: 204 })
  assert.equal(offer(s0, w0, idle).main?.label, 'Camp')
  assert.match(clean(s0.hint(w0)), /^Set down pack/)
  const want = ['Pack', 'Tent', 'Bedding', 'Chair']
  want.forEach((label, i) => {
    const { s, w } = camp(i)
    assert.equal(offer(s, w, idle).main?.label, label)
    assert.ok(clean(s.hint(w)).length)
  })
  let { s, w } = camp()
  assert.equal(offer(s, w, idle).main, null)
  assert.equal(clean(s.hint(w)), 'Find wood below the first stairs')
  s.wood = 1
  assert.equal(offer(s, w, idle).main?.label, 'Fire')
  assert.equal(clean(s.hint(w)), 'Build a fire')
  ;({ s, w } = lit())
  let o = offer(s, w, idle)
  assert.equal(o.main?.label, 'Chai')
  assert.deepEqual(codes(o.near), ['KeyK', 'KeyR'])
  assert.equal(clean(s.hint(w)), 'Brew chai')
  s.kettle = 'heating'
  o = offer(s, w, idle)
  assert.equal(o.main, null)
  assert.deepEqual(codes(o.near), ['KeyR'])
  assert.equal(clean(s.hint(w)), 'Chai is simmering…')
  s.kettle = 'ready'
  assert.equal(offer(s, w, idle).main?.label, 'Pour')
  assert.equal(clean(s.hint(w)), 'Pour chai')
  s.kettle = 'poured'
  s.time = 20
  s.burnUntil = s.time + burn
  o = offer(s, w, idle)
  assert.equal(o.main?.label, 'Sit')
  assert.deepEqual(codes(o.near), ['KeyK'])
  assert.equal(clean(s.hint(w)), 'Sit by the fire')
  s.meal = 0
  s.cooking = 3
  o = offer(s, w, idle)
  assert.equal(o.main, null)
  assert.deepEqual(codes(o.near), ['KeyR'])
  assert.equal(clean(s.hint(w)), 'Cooking berry pancakes…')
  s.cooking = 0
  assert.equal(offer(s, w, idle).main?.label, 'Eat')
  assert.equal(clean(s.hint(w)), 'Eat berry pancakes')
  s.burnUntil = s.time + 5
  assert.match(clean(s.hint(w)), /burning low/)
  s.wood = 1
  o = offer(s, w, idle)
  assert.equal(o.main?.label, 'Add log')
  assert.deepEqual(codes(o.near), ['KeyK', 'KeyR'])
  assert.equal(clean(s.hint(w)), 'Add a log to the fire')
})

test('every offered key does something when it is pressed', () => {
  const { s, w } = lit()
  s.kettle = 'poured'
  s.time = 20
  s.burnUntil = s.time + burn
  s.interact(w)
  assert.ok(w.seated)
  const seat = offer(s, w, idle)
  assert.deepEqual(codes(seat.seat), ['Escape', 'KeyE', 'KeyI'])
  assert.equal(seat.main, null)
  assert.equal(clean(s.hint(w)), '')
  const labels = [0, 1, 2].map(() => {
    s.switchInstrument(w)
    const o = offer(s, w, idle)
    assert.equal(o.notes, s.instrument === 'flute')
    assert.equal(o.tools.length, s.instrument ? 0 : 2)
    clean(s.hint(w))
    return o.seat.at(-1)!.label
  })
  assert.deepEqual(labels, ['Bansuri', 'Put away', 'Guitar'])
})

test('panels hide the controls, work dims only the action, rockets come first', () => {
  const { s, w } = lit()
  for (const panel of ['bag', 'fire', 'crackers', 'cook'] as const) {
    s.panel = panel
    const o = offer(s, w, idle)
    assert.equal(o.main, null)
    assert.equal(o.near.length + o.tools.length + o.seat.length, 0)
  }
  s.panel = null
  const busy = offer(s, w, { ...idle, busy: true })
  assert.equal(busy.main, null)
  assert.equal(busy.tools.length, 3)
  assert.equal(offer(s, w, { ...idle, nearRocket: true }).main?.label, 'Light')
  assert.equal(offer(s, w, { ...idle, torch: true }).tools[0].on, true)
})

test('no sentence in the game shows a key name on touch', () => {
  let count = 0
  for (const file of [
    'camp',
    'actions',
    'crackers',
    'main',
    'campUI',
    'clock',
  ]) {
    const source = readFileSync(
      new URL('./src/' + file + '.ts', import.meta.url),
      'utf8',
    )
    for (const [, text] of source.matchAll(
      /'([^'\n]*[a-z][^'\n]* [^'\n]*)'/g,
    )) {
      // Skip markup and pieces joined to a sentence, checked whole below.
      if (/[<>{};=]|^\s|\s$/.test(text)) continue
      clean(text)
      count++
    }
  }
  assert.ok(count > 50)
  assert.equal(
    plain('Gathered twigs and a log   ·   B for pack'),
    'Gathered twigs and a log',
  )
  assert.equal(
    plain('Picked berries  ·  K to cook at camp'),
    'Picked berries  ·  Cook at camp',
  )
  assert.equal(
    plain(
      '4 · Place rocket, then E to light   ·   G repeats   ·   Esc to close',
    ),
    'Place rocket, then light it',
  )
  assert.equal(
    plain('Collect berries or mushrooms on the trail · Esc to close'),
    'Collect berries or mushrooms on the trail',
  )
  assert.equal(
    plain('Fireworks · 1 Jan · 12 AM IST   /   M · Mute'),
    'Fireworks  ·  1 Jan  ·  12 AM IST',
  )
  assert.equal(
    plain('The twigs are burning   ·   Esc to leave'),
    'The twigs are burning',
  )
  assert.equal(plain('Guitar  ·  Play J for C'), 'Guitar  ·  Play C')
  assert.equal(
    plain('Sit by the fire to play.   R  ·  Rest at the chair'),
    'Sit by the fire to play.',
  )
})

test('the thumb has a dead zone, caps at one and follows a turned phone', () => {
  assert.deepEqual(thumb(5, 0, 44), { x: 0, y: 0 })
  assert.ok(Math.abs(thumb(300, 0, 44).x - 1) < 1e-9)
  const half = thumb(0, 26.4, 44)
  assert.ok(Math.abs(half.y - 0.5) < 1e-9)
  // Down the screen is right in the game, and screen left is game down.
  assert.deepEqual(unturn(0, 10, true), { x: 10, y: -0 })
  assert.deepEqual(unturn(-10, 0, true), { x: 0, y: 10 })
  assert.deepEqual(unturn(3, 4, false), { x: 3, y: 4 })
})
