import type { CampState } from './camp.ts'
import { finds } from './camp.ts'
import type { Walk } from './walk.ts'

// Touch mode decisions, free of the DOM. Every action carries the key code it
// stands for, so buttons and keyboard always run the same path.
export type Icon =
  | 'hand'
  | 'pack'
  | 'tent'
  | 'bed'
  | 'chair'
  | 'fire'
  | 'log'
  | 'cup'
  | 'pan'
  | 'rocket'
  | 'torch'
  | 'ball'
  | 'guitar'
  | 'flute'
  | 'stand'
  | 'moon'
  | 'sun'
export type Act = {
  code: string
  label: string
  // Longer wording for assistive technology.
  name: string
  icon: Icon
  on?: boolean
}
export type Offer = {
  // The large button. Null keeps its place but dims it.
  main: Act | null
  // Labelled pills, shown only while they would do something.
  near: Act[]
  tools: Act[]
  // Replaces the joystick while seated.
  seat: Act[]
  notes: boolean
}
const act = (
  code: string,
  label: string,
  icon: Icon,
  name = label,
  on?: boolean,
): Act => ({ code, label, icon, name, on })

const stages: [string, Icon, string][] = [
  ['Pack', 'pack', 'Set down pack'],
  ['Tent', 'tent', 'Pitch tent'],
  ['Bedding', 'bed', 'Unroll bedding'],
  ['Chair', 'chair', 'Unfold chair and table'],
]

function mainAct(s: CampState, w: Walk, rocket: boolean) {
  const e = (label: string, icon: Icon, name?: string) =>
    act('KeyE', label, icon, name)
  if (rocket) return e('Light', 'rocket', 'Light rocket')
  const i = s.nearby(w)
  if (i >= 0)
    return finds[i].kind === 'wood'
      ? e('Gather', 'log', 'Gather fallen wood')
      : e('Pick', 'hand', 'Collect ' + finds[i].kind)
  if (w.available) return e('Camp', 'tent', 'Set down pack here')
  if (!s.atCamp(w)) return null
  if (s.setup < 4) return e(...stages[s.setup])
  if (s.fire < 3) return s.wood ? e('Fire', 'fire', 'Build a fire') : null
  if (s.lowFire && s.wood) return e('Add log', 'log', 'Add a log to the fire')
  if (s.meal !== null)
    return s.cooking ? null : e('Eat', 'pan', 'Eat ' + s.dish.toLowerCase())
  if (s.kettle === 'packed') return e('Chai', 'cup', 'Brew chai')
  if (s.kettle === 'ready') return e('Pour', 'cup', 'Pour chai')
  if (s.kettle === 'poured' && w.nearChair && s.pour === 0)
    return e('Sit', 'chair', 'Sit by the fire')
  return null
}

export function offer(
  s: CampState,
  w: Walk,
  now: { busy: boolean; nearRocket: boolean; torch: boolean },
): Offer {
  const none: Offer = {
    main: null,
    near: [],
    tools: [],
    seat: [],
    notes: false,
  }
  // An open panel brings its own buttons.
  if (s.panel) return none
  const torch = act('KeyT', 'Torch', 'torch', 'Torch', now.torch)
  const crackers = act('KeyC', 'Crackers', 'rocket', 'Firecrackers')
  const sleep = act('KeyZ', 'Sleep', 'moon', 'Sleep in the tent')
  if (w.asleep)
    return { ...none, seat: [act('Escape', 'Wake', 'sun', 'Wake up')] }
  if (w.seated) {
    const seat = [act('Escape', 'Stand', 'stand', 'Stand up')]
    if (s.kettle === 'poured') seat.push(act('KeyE', 'Sip', 'cup', 'Sip chai'))
    seat.push(
      s.instrument === null
        ? act('KeyI', 'Guitar', 'guitar', 'Play guitar')
        : s.instrument === 'guitar'
          ? act('KeyI', 'Bansuri', 'flute', 'Switch to bansuri')
          : act('KeyI', 'Put away', 'pack', 'Put the bansuri away'),
    )
    if (!s.instrument && s.canSleep(w)) seat.push(sleep)
    return {
      ...none,
      seat,
      tools: s.instrument ? [] : [torch, crackers],
      notes: s.instrument === 'flute',
    }
  }
  const tools = [torch, act('KeyP', 'Fetch', 'ball', 'Play fetch'), crackers]
  if (now.busy) return { ...none, tools }
  const main = mainAct(s, w, now.nearRocket)
  const near: Act[] = []
  if (s.setup === 4 && s.atCamp(w)) {
    if (
      s.fire === 3 &&
      s.meal === null &&
      s.kettle !== 'heating' &&
      s.kettle !== 'ready' &&
      s.pour === 0
    )
      near.push(act('KeyK', 'Cook', 'pan', 'Cook at the fire'))
    // Eating stays reachable while a log or a find holds the large button.
    else if (s.meal !== null && !s.cooking && main?.label !== 'Eat')
      near.push(act('KeyK', 'Eat', 'pan', 'Eat ' + s.dish.toLowerCase()))
    if (w.nearChair && main?.label !== 'Sit')
      near.push(act('KeyR', 'Rest', 'chair', 'Rest at the chair'))
  }
  if (s.canSleep(w)) near.push(sleep)
  return { ...none, main, near, tools }
}

// Shortcuts that already have a button with the same word on it.
const onButtons =
  /^(Torch|Pack|Firecrackers|Cook|Rest|Rest at the chair|Guitar|Bansuri|Stand|Put away|Notes|Mute|Sip chai|Sleep|Wake up)$/
const keyed = /^(?:[A-Z]|Esc|\d(?: – \d)?) · /

// The same sentences without their key names.
export function plain(text: string) {
  return text
    .replace(/[ \t]+·[ \t]+/g, ' · ')
    .split(/\s+\/\s+|\u3000+\s*|\s{3,}/)
    .map((part) => {
      const s = part.trim()
      if (!keyed.test(s)) return s
      const label = s.replace(keyed, '')
      return onButtons.test(label) ? '' : label
    })
    .filter(Boolean)
    .join(' · ')
    .replace(/ · (?:B for pack|G repeats|Esc to \w+)/g, '')
    .replace(' · K to cook', ' · Cook')
    .replace(' · E to light', ' · Light it')
    .replace('then E to light', 'then light it')
    .replace(/Play [JKLU] for /, 'Play ')
    .replace(/ · /g, '  ·  ')
}

// Thumb travel to a walking vector, 0 inside the dead zone and 1 at the rim.
export function thumb(dx: number, dy: number, radius: number, dead = 0.2) {
  const d = Math.hypot(dx, dy) / radius
  if (d <= dead) return { x: 0, y: 0 }
  const k = Math.min(1, (d - dead) / (1 - dead)) / (d * radius)
  return { x: dx * k, y: dy * k }
}
// The turned stage is rotated a quarter clockwise, so its right is screen down.
export const unturn = (dx: number, dy: number, turned: boolean) =>
  turned ? { x: dy, y: -dx } : { x: dx, y: dy }
