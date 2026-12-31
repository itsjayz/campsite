import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  burn,
  gleams,
  lift,
  shell,
  shells,
  skyFlash,
  styles,
} from './src/fireworks.ts'
import type { Sparks } from './src/sparks.ts'

// Counts light instead of painting it.
function meter() {
  const seen = { points: 0, far: 0 }
  const mark = (x: number, y: number, a: number) => {
    assert.ok(Number.isFinite(x + y + a))
    seen.points++
    seen.far = Math.max(seen.far, Math.hypot(x, y))
  }
  const g = {
    add: (x: number, y: number, _: unknown, a: number) => mark(x, y, a),
    dot: (x: number, y: number, _: unknown, a: number) => mark(x, y, a),
    streak(x: number, y: number, vx: number, vy: number, n: number, along: Float32Array, sag: Float32Array) {
      for (let j = 0; j < n; j++) mark(x + vx * along[j], y + vy * along[j] + sag[j], 1)
    },
  } as unknown as Sparks
  return { g, seen }
}
test('every style opens into hundreds of sparks, spreads and burns out', () => {
  for (let style = 0; style < styles; style++) {
    const s = { x: 0, y: 0, radius: 90, style, seed: 77 }
    const at = (t: number, share?: number) => {
      const { g, seen } = meter()
      shell(g, s, t, share)
      return seen
    }
    assert.ok(at(0.5).points > 1500)
    assert.ok(at(1).far > at(0.2).far)
    assert.ok(at(1).far > 80 && at(1).far < 130)
    assert.ok(at(1, 0.3).points < at(1).points * 0.6)
    assert.ok(at(burn - 0.8).points > 40, 'glitter hangs in the air')
    assert.equal(at(burn).points, 0)
    assert.equal(at(-lift - 1).far >= 0, true)
  }
})
test('bursts overlap through the show and the finale fills the sky', () => {
  const open = (t: number) =>
    shells.filter(
      (s) => !s.fan && t > s.at && t < s.at + 2.5 && s.x > -200 && s.x < 943,
    ).length
  assert.ok(open(1.7) >= 6, 'midnight')
  let sum = 0
  for (let t = 10; t < 275; t++) sum += open(t)
  assert.ok(sum / 265 > 3)
  for (let t = 282; t < 296; t++) assert.ok(open(t) >= 4, 'finale at ' + t)
})
test('the ground and lake are lit only by open shells, without overexposure', () => {
  for (const t of [-1, 300, 400]) assert.deepEqual(gleams(t), [])
  for (let t = 0; t < 300; t += 0.1)
    for (const v of skyFlash(t)) assert.ok(v >= 0 && v < 1.1)
})
