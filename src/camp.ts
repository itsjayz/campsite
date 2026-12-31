import { GuitarGuide } from './guitar.ts'
import { distance, visible } from './trail.ts'
import type { Walk } from './walk.ts'
import type { Point } from './world.ts'

// Only the first bundle lies beside the trail. The rest are tucked away off
// the paths: deep in the eastern pines, behind the spring and at the far
// tips of both outer promontories.
export const finds = [
  { x: 308, y: 1463, kind: 'wood' },
  { x: 386, y: 1232, kind: 'acorns' },
  { x: 210, y: 777, kind: 'acorns' },
  { x: 651, y: 775, kind: 'acorns' },
  { x: 285, y: 661, kind: 'acorns' },
  { x: 521, y: 660, kind: 'acorns' },
  { x: 868, y: 1298, kind: 'wood' },
  { x: 62, y: 690, kind: 'wood' },
  { x: -724, y: 60, kind: 'wood' },
  { x: 1916, y: 106, kind: 'wood' },
  { x: 356, y: 1343, kind: 'berries' },
  { x: 496, y: 1110, kind: 'mushrooms' },
  { x: 234, y: 1001, kind: 'mushrooms' },
  { x: 565, y: 744, kind: 'berries' },
  { x: 359, y: 622, kind: 'mushrooms' },
  { x: 138, y: 697, kind: 'berries' },
] as const
export const recipes = ['Berry pancakes', 'Mushroom noodles'] as const
// A steady fire burns for five minutes. Each extra log adds the same again.
export const burn = 300
export const low = 90
export const fuels = ['Tinder', 'Twigs', 'Log'] as const
const tasks = [
  'Set down pack',
  'Pitch tent',
  'Unroll bedding',
  'Unfold chair & table',
]

export class CampState {
  time = 0
  setup = 0

  private satAt = -5
  // Set from the sky each frame. Sleep is for the dark.
  dark = false
  sleptAt = -99
  private wokeAt = -99
  private morningChai = false
  // How far the sunrise has put the fire out. One fire per sunrise: anything
  // lit afterwards burns as usual.
  private fading = 0
  private sunOut = false
  private kept = 0
  fire = 0
  kettle: 'packed' | 'heating' | 'ready' | 'poured' = 'packed'
  panel: 'bag' | 'fire' | 'crackers' | 'cook' | null = null
  gathered = new Map<number, number>()
  burnUntil = 0
  arrivedAt = 0
  guide = new GuitarGuide()
  instrument: 'guitar' | 'flute' | null = null
  noteAt = -9
  note = 0
  private tookOut = -9
  wood = 0
  acorns = 0
  berries = 0
  mushrooms = 0
  meal: number | null = null
  cooking = 0
  get dish() {
    return this.meal === null ? '' : recipes[this.meal]
  }
  canCook(i: number) {
    return i === 0 ? this.berries > 0 : i === 1 && this.mushrooms > 0
  }
  kitchen(w: Walk) {
    if (this.panel || w.asleep) return
    if (w.seated) return this.say('Stand up beside the fire to cook.')
    if (this.setup !== 4 || !this.atCamp(w))
      return this.say('Cook beside your campfire.')
    if (this.meal !== null) {
      if (this.cooking > 0)
        return this.say(
          this.fire === 3
            ? 'Still cooking…'
            : 'Relight the fire to finish cooking.',
        )
      this.say('Enjoyed the ' + this.dish.toLowerCase() + '.')
      this.meal = null
      return
    }
    if (this.fire !== 3) return this.say('Light the fire to cook.')
    if (this.kettle === 'heating' || this.kettle === 'ready' || this.pour > 0)
      return this.say('Finish pouring the chai first.')
    this.panel = 'cook'
  }
  cook(i: number) {
    if (this.meal !== null || !this.canCook(i) || this.fire !== 3) return
    if (i === 0) this.berries--
    else this.mushrooms--
    this.meal = i
    this.cooking = 6
    this.say(this.dish + ' on the stove…')
  }
  smokeUntil = 0
  ignited = -3
  private until = 0
  private message = ''
  private catchUntil = 0
  private boilAt = 0
  private pouredAt = -5
  get pour() {
    return Math.max(
      0,
      Math.min(
        1,
        (this.time - this.pouredAt) * 4,
        (1.35 - this.time + this.pouredAt) * 4,
      ),
    )
  }
  private lastSip = -3
  get lift() {
    const elapsed = this.time - this.lastSip
    const k = Math.max(0, Math.min(1, elapsed * 1.8, (2.4 - elapsed) * 1.5))
    return k * k * (3 - 2 * k)
  }
  get notice() {
    return this.time < this.until ? this.message : ''
  }
  say(message: string, duration = 2) {
    this.message = message
    this.until = this.time + duration
  }
  get remaining() {
    return this.fire === 3 ? Math.max(0, this.burnUntil - this.time) : 0
  }
  get lowFire() {
    return this.fire === 3 && this.remaining < low
  }
  // Firelight eases down over the last stretch of the burn.
  get blaze() {
    if (this.fire !== 3) return 1
    const full = 0.42 + 0.58 * Math.min(1, this.remaining / low)
    return full * (1 - 0.92 * this.fading)
  }
  update(dt: number, _player?: Point) {
    this.time += dt
    if ((this.fire === 1 || this.fire === 2) && this.time >= this.catchUntil) {
      this.fire = 0
      this.say('The flame faded. Try fresh tinder.')
    }
    if (this.fire === 3 && this.time >= this.burnUntil) {
      this.fire = 0
      this.say('The fire has burned down to embers.', 3)
    }
    if (this.fire === 3) {
      if (this.cooking > 0) {
        this.cooking = Math.max(0, this.cooking - dt)
        if (!this.cooking) this.say('K  ·  Eat ' + this.dish.toLowerCase(), 3)
      }
      if (this.kettle === 'heating' && (this.boilAt -= dt) <= 0)
        this.kettle = 'ready'
    }
  }
  nearby(w: Walk) {
    let nearest = -1,
      best = 81
    finds.forEach((p, i) => {
      if (this.gathered.has(i)) return
      const d = distance(w.player, p)
      if (d < best && visible(w.player, p)) {
        best = d
        nearest = i
      }
    })
    return nearest
  }
  atCamp(w: Walk) {
    return !!w.site && distance(w.player, w.site) < (this.setup < 4 ? 167 : 119)
  }
  hint(w: Walk) {
    if (this.panel) return ''
    if (this.notice) return this.notice
    if (w.asleep)
      return !this.dark
        ? 'E  ·  Wake up'
        : this.time - this.sleptAt > 2 && this.time - this.sleptAt < 7
          ? 'E  ·  Wake up'
          : ''
    if (w.seated) {
      if (this.instrument === 'guitar')
        return '1 – 5 · Notes　　 I · Bansuri　　 Esc · Stand'
      if (this.instrument)
        return this.time - this.tookOut < 4 && this.noteAt < this.tookOut
          ? '1 – 5  ·  Play the bansuri     /     I  ·  Put away'
          : ''
      return this.time - this.satAt > 3 || this.time - this.lastSip < 2.4
        ? ''
        : (this.kettle === 'poured' ? 'E  ·  Sip chai     /     ' : '') +
            'I  ·  Guitar     /     ' +
            (this.canSleep(w) ? 'Z  ·  Sleep     /     ' : '') +
            'Esc  ·  Stand'
    }
    const i = this.nearby(w)
    if (i >= 0)
      return finds[i].kind === 'wood'
        ? 'E  ·  Gather fallen wood'
        : 'E  ·  Collect ' + finds[i].kind
    if (w.available) return 'E  ·  Set down pack in the ' + w.available
    if (this.atCamp(w)) {
      const bed =
        this.canSleep(w) && w.nearTent ? '     /     Z  ·  Sleep' : ''
      if (this.setup < 4) return 'E  ·  ' + tasks[this.setup] + bed
      const rest = (w.nearChair ? '     /     R  ·  Rest' : '') + bed
      // Daylight needs no fire, so nothing nags for one.
      if (!this.fire && !this.wood && this.sunOut)
        return rest.replace(/^[\s/]+/, '')
      if (this.fire < 3)
        return (
          (this.wood
            ? 'E  ·  Build a fire'
            : this.burnUntil
              ? 'Search off the trails for fallen wood'
              : 'Find wood below the first stairs') + rest
        )
      if (this.lowFire)
        return this.wood
          ? 'E  ·  Add a log to the fire'
          : 'The fire is burning low  ·  Search for fallen wood'
      if (this.meal !== null)
        return (
          (this.cooking
            ? 'Cooking ' + this.dish.toLowerCase() + '…'
            : 'K  ·  Eat ' + this.dish.toLowerCase()) + rest
        )
      if (this.kettle === 'packed')
        return (
          (this.morningChai ? 'E  ·  Brew morning chai' : 'E  ·  Brew chai') +
          '     /     K  ·  Cook' +
          rest
        )
      if (this.kettle === 'heating') return 'Chai is simmering…' + rest
      if (this.kettle === 'ready') return 'E  ·  Pour chai'
      if (w.nearChair)
        return 'E  ·  Sit by the fire     /     K  ·  Cook' + bed
      return 'K  ·  Cook     /     Walk over to the chair' + bed
    }
    const here = this.time - this.arrivedAt
    if (here < 6)
      return 'T  ·  Torch     /     B  ·  Pack     /     Gather fallen wood on the way up'
    if (here < 9) return 'P  ·  Play fetch with your dog'
    if (here < 14) return 'T  ·  Torch     /     C  ·  Firecrackers'
    return ''
  }
  // Guitar, then bansuri, then both back in the pack. Only while seated.
  switchInstrument(w: Walk) {
    if (this.panel) return
    if (!w.seated) {
      this.say(
        this.setup === 4
          ? 'Sit by the fire to play.   R  ·  Rest at the chair'
          : 'The guitar and bansuri are packed for camp.',
      )
      return
    }
    this.instrument =
      this.instrument === null
        ? 'guitar'
        : this.instrument === 'guitar'
          ? 'flute'
          : null
    if (this.instrument === 'guitar') this.guide = new GuitarGuide()
    this.tookOut = this.time
    this.until = 0
  }
  play(index: number) {
    if (!this.instrument || this.panel) return false
    this.noteAt = this.time
    this.note = index
    return true
  }
  canSleep(w: Walk) {
    return this.dark && this.setup >= 3 && this.atCamp(w) && !this.panel
  }
  sleep(w: Walk) {
    if (!this.canSleep(w) || !w.sleep()) return
    this.sleptAt = this.time
    this.instrument = null
    this.until = 0
  }
  wake(w: Walk) {
    if (!w.wake()) return
    this.wokeAt = this.time
    this.until = 0
    this.say(this.dark ? 'Still dark out' : 'Good morning', 1.8)
  }
  // The tent door: 0 open, 1 zipped shut.
  door(w: Walk) {
    const k = w.asleep
      ? (this.time - this.sleptAt) / 0.9
      : 1 - (this.time - this.wokeAt) / 0.6
    return Math.max(0, Math.min(1, k))
  }
  // The lantern inside goes out once the camper has settled.
  get lampOut() {
    return Math.max(0, Math.min(1, (this.time - this.sleptAt - 5) / 3))
  }
  // A new day empties the old cup, so there is chai to brew at sunrise.
  freshen(w: Walk) {
    if (this.morningChai || w.settled || this.kettle !== 'poured') return
    // It takes a fire lit after sunrise.
    if (!this.sunOut || this.fire !== 3) return
    if (this.pour > 0) return
    this.kettle = 'packed'
    this.morningChai = true
  }
  settleFire(embers: number) {
    if (this.sunOut) return
    // Never put out a pot that is still on the flame.
    const busy =
      this.kettle === 'heating' || this.kettle === 'ready' || this.cooking > 0
    this.fading = this.fire === 3 ? Math.min(embers, busy ? 0.8 : 1) : 0
    if (embers < 1 || this.fading === 0.8) return
    this.sunOut = true
    if (this.fire !== 3) return
    this.kept = this.remaining
    this.fading = 0
    this.fire = 0
    this.burnUntil = this.time
    this.smokeUntil = this.time + 2.55
  }
  nightfall() {
    // Going back to night brings back the fire the sun put out.
    if (this.sunOut && this.kept && !this.fire) {
      this.fire = 3
      this.burnUntil = this.time + this.kept
      this.smokeUntil = 0
    }
    this.sunOut = false
    this.fading = this.kept = 0
    this.morningChai = false
  }
  rest(w: Walk) {
    if (this.panel || this.setup < 4 || !w.nearChair || w.settled) return
    w.sit()
    this.satAt = this.time
    this.lastSip = this.time - 2.5
    this.until = 0
  }
  interact(w: Walk) {
    if (this.panel) return
    if (w.asleep) return this.wake(w)
    this.until = 0
    if (w.seated) {
      if (this.kettle !== 'poured') {
        w.stand()
        return
      }
      if (this.time - this.lastSip > 2.4) this.lastSip = this.time
      return
    }
    const i = this.nearby(w)
    if (i >= 0) {
      this.gathered.set(i, this.time)
      if (finds[i].kind === 'wood') {
        this.wood++
        this.say('Gathered twigs and a log   ·   B for pack', 1.4)
      } else if (finds[i].kind === 'acorns') {
        this.acorns += 3
        this.say('Three acorns for the camp table', 1.4)
      } else {
        const fruit = finds[i].kind === 'berries'
        if (fruit) this.berries++
        else this.mushrooms++
        this.say('Picked ' + finds[i].kind + '  ·  K to cook at camp')
      }
      w.syncGear(this.setup, this.wood > 0)
      return
    }
    if (w.available) return this.place(w)
    if (!this.atCamp(w)) return
    if (this.setup < 4) {
      this.setup++
      w.syncGear(this.setup, this.wood > 0)
      return
    }
    if (this.fire < 3) {
      if (this.wood) this.panel = 'fire'
      else
        this.say(
          this.burnUntil
            ? 'Fallen branches hide away from the paths.'
            : 'Look for fallen branches just below the stairs.',
        )
      return
    }
    if (this.lowFire && this.wood) return this.stoke()
    if (this.meal !== null) return this.kitchen(w)
    if (this.kettle === 'packed') {
      this.kettle = 'heating'
      this.boilAt = 4
    } else if (this.kettle === 'ready') {
      this.kettle = 'poured'
      this.pouredAt = this.time
      this.say('Pouring chai…', 1.35)
    } else if (this.kettle === 'poured' && w.nearChair && this.pour === 0) {
      this.rest(w)
    }
  }
  place(w: Walk, site?: { x: number; y: number }) {
    w.interact(site)
    this.setup = 1
    w.syncGear(this.setup, this.wood > 0)
  }
  feed(index: number) {
    if (this.panel !== 'fire' || !this.wood || this.fire === 3) return
    this.until = 0
    if (index !== this.fire) {
      this.smokeUntil = this.time + 2.55
      this.fire = 0
      this.say(
        index === 2
          ? 'The log smothers the flame. Start smaller.'
          : 'Try tinder, then dry twigs.',
      )
      return
    }
    this.smokeUntil = 0
    this.fire++
    if (this.fire === 1) this.ignited = this.time
    this.catchUntil = this.time + (this.fire === 1 ? 7 : 12)
    if (this.fire === 3) {
      this.wood--
      this.panel = null
      this.burnUntil = this.time + burn
    }
  }
  stoke() {
    if (!this.lowFire || !this.wood) return
    this.wood--
    this.burnUntil = this.time + this.remaining + burn
    this.say('The log settles into the coals.', 1.6)
  }
}
