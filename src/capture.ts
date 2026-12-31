import { CampState, burn } from './camp.ts'
import { Walk } from './walk.ts'
import { CampActions } from './actions.ts'
import { Crackers } from './crackers.ts'
import { Torch } from './torch.ts'
import { Arrival } from './arrival.ts'
import type { Evening } from './clock.ts'

// Capture and review tools. Active only with ?capture=1, never in normal play.
export const capture =
  typeof location !== 'undefined' &&
  ['localhost', '127.0.0.1', '[::1]'].includes(location.hostname) &&
  new URLSearchParams(location.search).get('capture') === '1'

export function expose(handles: Record<string, unknown>) {
  if (capture) Object.assign(window, { camp: handles })
}

export const shortcuts = ['F1', 'F2', 'F3', 'F4', 'F5', 'KeyH'] as const
export type Shot = (typeof shortcuts)[number]
export function isShortcut(code: string, enabled = capture): code is Shot {
  return enabled && shortcuts.some((k) => k === code)
}
type Take = {
  walk: Walk
  state: CampState
  arrival: Arrival
  actions: CampActions
  crackers: Crackers
  torch: Torch
  evening: Evening
}
// Preserve the objects held by live art, sound, controls and the gust listener.
// A new take clears pending hand contacts, physics, fuel timers and effects.
export function stageTake(key: Exclude<Shot, 'KeyH'>, take: Take) {
  const { walk, state, arrival, actions, crackers, torch, evening } = take
  if (key === 'F4' && arrival.done) {
    evening.rehearse(10)
    return false
  }
  const fresh = new Walk()
  fresh.player = Object.assign(walk.player, fresh.player)
  fresh.dog = Object.assign(walk.dog, fresh.dog)
  Object.assign(walk, fresh)
  walk.site = undefined
  Object.assign(state, new CampState())
  Object.assign(actions, new CampActions(state, walk))
  actions.anchor = undefined
  Object.assign(crackers, new Crackers())
  Object.assign(torch, new Torch())
  Object.assign(arrival, new Arrival())
  evening.rehearse(key === 'F4' ? 10 : 100, key === 'F5')
  if (key === 'F1') arrival.begin()
  else {
    arrival.skip()
    if (key === 'F2') {
      Object.assign(walk.player, { x: 278, y: 1616 })
      Object.assign(walk.dog, { x: 308, y: 1593 })
    } else {
      Object.assign(walk.player, { x: 320, y: 204 })
      walk.interact()
      state.setup = 4
      state.fire = 3
      state.burnUntil = state.time + burn
      state.kettle = 'poured'
      walk.syncGear(4, false)
      state.rest(walk)
    }
  }
  return true
}
